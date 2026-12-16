/**
 * Voice Journal Service
 * Audio diary with Speech-to-Text + AI mood/insight extraction.
 *
 * Strategy:
 *  1. Record audio via MediaRecorder (browser-native, no SDK)
 *  2. Upload to Supabase storage (voice-journals bucket)
 *  3. Send audio to the NVIDIA model through the server connector
 *     - It transcribes and detects mood, symptoms, keywords, and insight
 *  4. Fallback: Web Speech API for real-time browser transcription
 *  5. Save transcript + AI analysis to voice_journals table
 *
 * Tables: voice_journals
 */

import { supabase as typedSupabase } from '@/integrations/supabase/client';
// Cast para acesso a tabelas ainda não presentes nos tipos gerados
const supabase = typedSupabase as any;
import { nemotronChat, isNemotronAvailable } from '@/lib/nemotron';

import { logger } from '@/lib/logger';
import { createPrivateUploadPath, validateMedicalUpload } from '@/lib/secureUpload';
export type ProcessingStatus = 'pending' | 'transcribing' | 'analyzing' | 'completed' | 'failed';

export type DetectedMood = 'happy' | 'calm' | 'sad' | 'anxious' | 'angry' | 'neutral' | 'tired';

export interface VoiceJournalEntry {
  id?: string;
  user_id?: string;
  audio_url: string;
  duration_seconds: number;
  transcript?: string;
  transcript_language?: string;
  transcript_confidence?: number;
  detected_mood?: DetectedMood;
  detected_symptoms?: string[];
  detected_keywords?: string[];
  ai_summary?: string;
  ai_insight?: string;
  recorded_at?: string;
  created_at?: string;
  processing_status?: ProcessingStatus;
}

export interface AudioAnalysisResult {
  transcript: string;
  language: string;
  confidence: number;
  mood: DetectedMood;
  symptoms: string[];
  keywords: string[];
  summary: string;
  insight: string;
}

/* ---------- Recording ---------- */

export interface RecordingController {
  start: () => Promise<void>;
  stop: () => Promise<{ blob: Blob; durationSeconds: number } | null>;
  cancel: () => void;
  isRecording: () => boolean;
  getAnalyser: () => AnalyserNode | null;
}

/**
 * Create a recording controller using MediaRecorder.
 * Captures audio via microphone, emits amplitude data via AnalyserNode.
 */
export function createRecordingController(): RecordingController {
  let mediaRecorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  let chunks: Blob[] = [];
  let startTime = 0;
  let analyser: AnalyserNode | null = null;
  let audioContext: AudioContext | null = null;

  const isRecording = () => mediaRecorder?.state === 'recording';

  const start = async () => {
    if (isRecording()) return;
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    chunks = [];
    const mimeType = pickMimeType();
    mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mediaRecorder.start(1000); // collect every 1s
    startTime = Date.now();
  };

  const stop = () => {
    return new Promise<{ blob: Blob; durationSeconds: number } | null>((resolve) => {
      if (!mediaRecorder || !isRecording()) {
        resolve(null);
        return;
      }
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mediaRecorder?.mimeType || 'audio/webm' });
        const durationSeconds = Math.round((Date.now() - startTime) / 1000);
        cleanup();
        resolve({ blob, durationSeconds });
      };
      mediaRecorder.stop();
    });
  };

  const cancel = () => {
    if (mediaRecorder && isRecording()) {
      try { mediaRecorder.stop(); } catch { /* noop */ }
    }
    cleanup();
  };

  const cleanup = () => {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    if (audioContext?.state !== 'closed') {
      audioContext?.close().catch((e) => { logger.debug('Audio cleanup/autoplay failed', { error: e }); });
    }
    audioContext = null;
    analyser = null;
    mediaRecorder = null;
    chunks = [];
  };

  const getAnalyser = () => analyser;

  return { start, stop, cancel, isRecording, getAnalyser };
}

function pickMimeType(): string | undefined {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) return c;
  }
  return undefined;
}

/* ---------- Upload ---------- */

export async function uploadVoiceAudio(userId: string, blob: Blob): Promise<string> {
  validateMedicalUpload(new File([blob], 'voice-journal', { type: blob.type }), 'audio');
  const path = createPrivateUploadPath(userId, new File([blob], 'voice-journal', { type: blob.type }), 'voice-journals');
  const { error } = await supabase.storage.from('voice-journals').upload(path, blob, {
    contentType: blob.type,
    cacheControl: '3600',
  });
  if (error) throw new Error(error.message);
  return path;
}

/* ---------- AI Analysis (audio → text + mood + insight) ---------- */

const AUDIO_ANALYSIS_PROMPT = `Estás a ouvir um diário de voz pessoal sobre saúde e bem-estar.
Analisa o áudio e responde APENAS com JSON válido (sem markdown) neste formato:
{
  "transcript": "transcrição completa palavra-a-palavra na língua falada",
  "language": "código ISO 639-1 (pt, en, es, fr, hi, sw, etc.)",
  "confidence": 0.0 a 1.0,
  "mood": "happy | calm | sad | anxious | angry | neutral | tired",
  "symptoms": ["sintomas mencionados, ex: dor de cabeça, insónia, fadiga"],
  "keywords": ["tópicos principais, ex: trabalho, família, sono"],
  "summary": "resumo em 1 frase do que a pessoa partilhou",
  "insight": "insight empático e prático em 2-3 frases. NÃO dês conselho médico. Valida os sentimentos, sugere 1 pequeno passo de bem-estar."
}
Se não conseguires ouvir claramente, define confidence baixo e transcribe o que entenderes.`;

/**
 * F51 — Análise com NVIDIA Nemotron omni (motor principal).
 * Recebe o PATH do áudio WAV no storage (o gateway descarrega via signed URL).
 */
export async function analyzeAudioWithNemotron(audioPath: string): Promise<AudioAnalysisResult | null> {
  if (!isNemotronAvailable()) return null;
  try {
    const signedUrl = await getSignedAudioUrl(audioPath);
    const res = await nemotronChat({
      mode: 'raw',
      systemPrompt: AUDIO_ANALYSIS_PROMPT,
      userMessage: 'Analisa o áudio do diário de voz.',
      audio: { url: signedUrl, format: 'wav' },
      reasoning_budget: 512,
      max_tokens: 1500,
    });
    const jsonMatch = res.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as Partial<AudioAnalysisResult>;
    if (!parsed.transcript) return null;
    const MOODS: DetectedMood[] = ['happy', 'calm', 'sad', 'anxious', 'angry', 'neutral', 'tired'];
    return {
      transcript: String(parsed.transcript),
      language: String(parsed.language ?? 'pt'),
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.7,
      mood: MOODS.includes(parsed.mood as DetectedMood) ? (parsed.mood as DetectedMood) : 'neutral',
      symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms.map(String) : [],
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.map(String) : [],
      summary: String(parsed.summary ?? ''),
      insight: String(parsed.insight ?? ''),
    };
  } catch (err) {
    logger.warn('[voiceJournal] NVIDIA audio analysis unavailable:', { error: err });
    return null;
  }
}

/**
 * Converts recorded audio to WAV and analyzes it through the NVIDIA connector.
 */
export async function analyzeAudioSmart(
  blob: Blob,
  userId: string,
): Promise<{ analysis: AudioAnalysisResult | null; audioPath: string }> {
  let wavBlob: Blob | null = null;
  try {
    wavBlob = await convertBlobToWav16k(blob);
  } catch (err) {
    logger.warn('[voiceJournal] conversão WAV falhou — usa o original:', { error: err });
  }
  const audioPath = await uploadVoiceAudio(userId, wavBlob ?? blob);

  // 1. Nemotron omni (motor principal F51)
  if (wavBlob) {
    const nv = await analyzeAudioWithNemotron(audioPath);
    if (nv) return { analysis: nv, audioPath };
  }
  return { analysis: null, audioPath };
}

/** webm/opus → WAV 16kHz mono 16-bit (via decodeAudioData + OfflineAudioContext). */
export async function convertBlobToWav16k(blob: Blob, maxSeconds = 90): Promise<Blob> {
  const arrayBuf = await blob.arrayBuffer();
  const ac = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await ac.decodeAudioData(arrayBuf);
  } finally {
    await ac.close().catch(() => { /* noop */ });
  }

  const rate = 16000;
  const seconds = Math.min(decoded.duration, maxSeconds);
  const frames = Math.max(1, Math.ceil(seconds * rate));
  const offline = new OfflineAudioContext(1, frames, rate);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start(0, 0, seconds);
  const rendered = await offline.startRendering();

  const samples = rendered.getChannelData(0);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let off = 44;
  for (let i = 0; i < samples.length; i++, off += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/* ---------- Web Speech API fallback (browser-native) ---------- */

export interface WebSpeechResult {
  transcript: string;
  language: string;
  confidence: number;
}

/**
 * Use the Web Speech API (browser-native) to transcribe speech in real time.
 * This is free and works offline in Chrome/Edge. Returns a controller that
 * the caller can use to start/stop and collect interim results.
 */
export function createWebSpeechController(onResult: (r: WebSpeechResult, isFinal: boolean) => void): {
  start: (lang: string) => Promise<void>;
  stop: () => void;
  isSupported: () => boolean;
} {
  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  let recognition: any = null;

  return {
    isSupported: () => Boolean(SpeechRecognition),
    start: async (lang: string) => {
      if (!SpeechRecognition) throw new Error('Web Speech API not supported');
      recognition = new SpeechRecognition();
      recognition.lang = lang;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal) final += r[0].transcript;
          else interim += r[0].transcript;
        }
        if (final) onResult({ transcript: final, language: lang, confidence: 0.9 }, true);
        else if (interim) onResult({ transcript: interim, language: lang, confidence: 0.5 }, false);
      };
      recognition.onerror = (e: any) => logger.warn('[webSpeech] error:', e.error);
      recognition.start();
    },
    stop: () => {
      try { recognition?.stop(); } catch { /* noop */ }
    },
  };
}

/* ---------- DB operations ---------- */

export async function saveVoiceJournal(userId: string, entry: Omit<VoiceJournalEntry, 'id' | 'user_id'>): Promise<VoiceJournalEntry> {
  const { data, error } = await supabase
    .from('voice_journals')
    .insert({ user_id: userId, ...entry })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function getVoiceJournals(userId: string, limit = 30): Promise<VoiceJournalEntry[]> {
  const { data, error } = await supabase
    .from('voice_journals')
    .select('*')
    .eq('user_id', userId)
    .order('recorded_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function deleteVoiceJournal(id: string): Promise<void> {
  const { error } = await supabase.from('voice_journals').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function getSignedAudioUrl(audioPath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('voice-journals').createSignedUrl(audioPath, 60);
  if (error) throw new Error(error.message);
  if (!data?.signedUrl) throw new Error('Não foi possível gerar uma ligação temporária para o áudio.');
  return data.signedUrl;
}

/* ---------- Mood helpers ---------- */

export const MOOD_LABELS: Record<DetectedMood, { label: string; emoji: string; color: string }> = {
  happy: { label: 'Feliz', emoji: '😊', color: '#F59E0B' },
  calm: { label: 'Calmo', emoji: '😌', color: '#10B981' },
  sad: { label: 'Triste', emoji: '😢', color: '#3B82F6' },
  anxious: { label: 'Ansioso', emoji: '😰', color: '#8B5CF6' },
  angry: { label: 'Irritado', emoji: '😤', color: '#EF4444' },
  neutral: { label: 'Neutro', emoji: '😐', color: '#64748B' },
  tired: { label: 'Cansado', emoji: '😴', color: '#06B6D4' },
};

/** Format duration in MM:SS */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

