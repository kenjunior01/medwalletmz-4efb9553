import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from '@/contexts/LocationContext';
import { useCountry } from '@/contexts/CountryContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft, Sparkles, AlertTriangle, Stethoscope,
  CheckCircle2, Mic, MicOff, Loader2, Volume2, ShieldCheck,
  HeartPulse, Lightbulb, Hospital, Pill, Building2, MapPin, Phone,
} from "@/components/icons/lucide-compat";
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { speakText } from '@/lib/googleTTS';
import { playElevenLabsSpeech } from '@/lib/voiceTts';
import { triageLocalFallback } from '@/lib/triageFallback';
import { getSpeechLocale } from '@/lib/speechLocale';
import { TRIAGE_CLIENT_TIMEOUT_MS } from '../../../supabase/functions/_shared/triageAvailability';
import type { RegionalContext } from '../../../supabase/functions/_shared/regionalContextPolicy';
import { Checkbox } from '@/components/ui/checkbox';

import { logger } from '@/lib/logger';
interface TriageResult {
  severity: string;
  recommendation: string;
  suggested_specialty: string;
  summary?: string;
  red_flags?: string[];
  self_care?: string[];
  possible_causes?: { name: string; likelihood?: string }[];
  when_to_seek_help?: string;
  follow_up_questions?: string[];
  information_gaps?: string[];
  data_quality?: 'insuficiente' | 'parcial' | 'adequada';
  _provider?: string;
  _note?: string;
  regional_context?: RegionalContext;
}

const sevColor: Record<string, string> = {
  baixa: 'bg-pharmacy text-pharmacy-foreground',
  moderada: 'bg-warning text-warning-foreground',
  alta: 'bg-destructive text-destructive-foreground',
  'emergência': 'bg-destructive text-destructive-foreground animate-pulse',
};

function RegionalContextDetails({ context, english }: { context: RegionalContext; english: boolean }) {
  const messages: Record<string, string> = english ? {
    available: 'Regional data considered', partial: 'Partial regional coverage', unavailable: 'Regional data unavailable; assessment continued without them.',
    authentication_required: 'Sign in to use regional data.', invalid_location: 'No valid location available.', emergency_skipped: 'Regional lookup skipped to avoid delaying emergency care.',
  } : {
    available: 'Dados regionais considerados', partial: 'Cobertura regional parcial', unavailable: 'Dados regionais indisponíveis; a avaliação continuou sem eles.',
    authentication_required: 'Entre na conta para utilizar dados regionais.', invalid_location: 'Sem localização válida disponível.', emergency_skipped: 'Consulta regional dispensada para não atrasar atendimento de emergência.',
  };
  const value = (v: number | null | undefined, suffix: string) => v == null ? (english ? 'Not available' : 'Indisponível') : `${v}${suffix}`;
  const sourceNames = { weather: 'Google Weather', air: 'Google Air Quality', pollen: 'Google Pollen' };
  const sourceLinks = {
    weather: 'https://developers.google.com/maps/documentation/weather/reference/rest/v1/currentConditions/lookup',
    air: 'https://developers.google.com/maps/documentation/air-quality',
    pollen: 'https://developers.google.com/maps/documentation/pollen/reference/rest/v1/forecast/lookup',
  };
  return <section aria-label={english ? 'Regional context used' : 'Contexto regional utilizado'} className="space-y-3 rounded-2xl border bg-muted/30 p-4">
    <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /><h3 className="text-sm font-semibold">{english ? 'Regional context used' : 'Contexto regional utilizado'}</h3></div>
    <p role="status" className="text-xs text-muted-foreground">{messages[context.status]}</p>
    <p className="text-xs text-muted-foreground">{english ? 'Approximate area' : 'Zona aproximada'}{context.city ? `: ${context.city}` : ''}</p>
    {context.weather && <dl className="grid grid-cols-2 gap-3 text-xs">
      <div><dt className="text-muted-foreground">{english ? 'Outdoor temperature' : 'Temperatura ambiente'}</dt><dd className="mt-1 font-semibold">{value(context.weather.temperature_c, ' °C')}</dd></div>
      <div><dt className="text-muted-foreground">{english ? 'Feels like' : 'Sensação térmica'}</dt><dd className="mt-1 font-semibold">{value(context.weather.feels_like_c, ' °C')}</dd></div>
      <div><dt className="text-muted-foreground">{english ? 'Humidity' : 'Humidade'}</dt><dd className="mt-1 font-semibold">{value(context.weather.humidity_percent, '%')}</dd></div>
      <div><dt className="text-muted-foreground">{english ? 'UV index' : 'Índice UV'}</dt><dd className="mt-1 font-semibold">{value(context.weather.uv_index, '')}</dd></div>
    </dl>}
    {context.air && <p className="text-xs">{english ? 'Universal air quality index' : 'Índice universal de qualidade do ar'}: <strong>{context.air.index}/100</strong> — {english ? 'higher means cleaner air' : 'mais alto indica ar mais limpo'}</p>}
    {context.pollen?.length > 0 && <p className="text-xs">{english ? 'Pollen index' : 'Índice de pólen'}: {context.pollen.map(v => `${({ TREE: english ? 'Trees' : 'Árvores', GRASS: english ? 'Grass' : 'Gramíneas', WEED: english ? 'Weeds' : 'Ervas' })[v.type] ?? v.type} ${v.index}/5`).join(' · ')}</p>}
    <ul className="space-y-1 border-t pt-2 text-[11px] text-muted-foreground">
      {context.sources.map(source => <li key={source.kind}>
        <a href={sourceLinks[source.kind]} target="_blank" rel="noopener noreferrer" className="underline">{sourceNames[source.kind]}</a>: {source.status === 'available' ? (english ? 'available' : 'disponível') : source.status === 'stale' ? (english ? 'outdated; not used' : 'desatualizado; não utilizado') : (english ? 'unavailable; not used' : 'indisponível; não utilizado')}
        {source.observed_at && <> · <time dateTime={source.observed_at}>{new Date(source.observed_at).toLocaleString(english ? 'en-GB' : 'pt-PT')}</time></>}
        {['permission_denied', 'service_not_enabled', 'server_key_referrer_restricted'].includes(source.reason ?? '') && <> · {english ? 'Google permission required' : 'Google não autorizou esta fonte'}</>}
      </li>)}
    </ul>
    <p className="text-[11px] leading-relaxed text-muted-foreground">{english ? 'Environmental conditions are not your body temperature and do not confirm the cause of symptoms. No current local outbreaks have been verified.' : 'As condições ambientais não são a temperatura do corpo e não confirmam a causa dos sintomas. Não foram verificados surtos locais atuais.'}</p>
  </section>;
}

export default function Triage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, locale } = useCountry();
  const { coordinates, coordinatesSource, city, requestLocation, loading: locationLoading, error: locationError, calculateDistance, countryCode } = useLocation();
  const isUk = countryCode === 'GB';
  const [symptoms, setSymptoms] = useState('');
  const [age, setAge] = useState('');
  const [duration, setDuration] = useState('');
  const [temperatureC, setTemperatureC] = useState('');
  const [painLevel, setPainLevel] = useState('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [includeRegionalContext, setIncludeRegionalContext] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [result, setResult] = useState<TriageResult | null>(null);
  const [nearbyDoctors, setNearbyDoctors] = useState<any[]>([]);
  const [nearbyFacilities, setNearbyFacilities] = useState<{ hospitals: any[]; clinics: any[]; pharmacies: any[] }>({ hospitals: [], clinics: [], pharmacies: [] });
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  useEffect(() => {
    if (isUk) {
      setNearbyDoctors([]);
      setNearbyFacilities({ hospitals: [], clinics: [], pharmacies: [] });
    }
  }, [isUk]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const symptomsParam = params.get('symptoms');
    if (symptomsParam) {
      setSymptoms(symptomsParam);
    }
  }, []);

  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => setRecordingTime(t => t + 1), 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      if ((window as any).recognition) {
        (window as any).recognition.stop();
      }
    } else {
      setIsRecording(true);
      const speechLocale = getSpeechLocale(locale);
      toast.info(isUk ? 'Listening' : t('health.listening'), {
        description: isUk ? 'Describe your symptoms clearly.' : t('health.listening_description'),
      });

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        toast.error(isUk ? 'Speech recognition is not supported on this device.' : t('health.stt_not_supported'));
        setIsRecording(false);
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.lang = speechLocale.stt;
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setSymptoms(prev => prev ? prev + " " + transcript : transcript);
        toast.success(isUk ? 'Speech transcribed.' : t('health.audio_transcribed'));
      };

      recognition.onerror = (event: any) => {
        logger.error("Erro no reconhecimento de voz:", event.error);
        setIsRecording(false);
        toast.error(isUk ? `Speech recognition error: ${event.error}` : t('health.audio_error') + event.error);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      (window as any).recognition = recognition;
      recognition.start();
    }
  };

  const findNearbyDoctors = async (specialtyName: string) => {
    try {
      const { data: specs } = await supabase
        .from('medical_specialties')
        .select('id, name')
        .ilike('name', `%${specialtyName}%`)
        .limit(1);
      const specialtyId = specs?.[0]?.id;
      const { data } = await (supabase as any).rpc('list_public_doctors', { _specialty_id: specialtyId || null });
      let list = ((data as any[]) || []).slice(0, 10).map((doctor) => ({
        ...doctor,
        profiles: { full_name: doctor.full_name, avatar_url: doctor.profile_avatar_url },
        medical_specialties: { name: doctor.specialty_name, icon: doctor.specialty_icon },
      }));
      if (coordinates) {
        list = list
          .map((d) => ({
            ...d,
            _dist: d.latitude && d.longitude ? calculateDistance(d.latitude, d.longitude) : null,
          }))
          .sort((a, b) => (a._dist ?? 9999) - (b._dist ?? 9999));
      }
      const top = list.slice(0, 3);
      setNearbyDoctors(top);
    } catch (e) {
      logger.warn('nearby doctors failed', { error: e });
    }
  };

  const findNearbyFacilities = async () => {
    try {
      const withDist = (rows: any[]) => {
        if (!coordinates) return (rows || []).slice(0, 3);
        return (rows || [])
          .map((r) => ({ ...r, _dist: r.latitude && r.longitude ? calculateDistance(r.latitude, r.longitude) : null }))
          .sort((a, b) => (a._dist ?? 9999) - (b._dist ?? 9999))
          .slice(0, 3);
      };
      const [h, c, p] = await Promise.all([
        (supabase as any).from('hospitals').select('id, name, city, latitude, longitude, phone, address').eq('is_active', true).limit(30),
        (supabase as any).from('clinics').select('id, name, city, latitude, longitude, phone, address').eq('is_active', true).limit(30),
        (supabase as any).from('pharmacies').select('id, name, city, latitude, longitude, phone, address').eq('is_active', true).limit(30),
      ]);
      setNearbyFacilities({
        hospitals: withDist(h.data || []),
        clinics: withDist(c.data || []),
        pharmacies: withDist(p.data || []),
      });
    } catch (e) {
      logger.warn('nearby facilities failed', { error: e });
    }
  };

  const run = async () => {
    if (!symptoms.trim()) return toast.error(isUk ? 'Please describe your symptoms before continuing.' : t('doctor_register.required_fields_error'));
    if (!aiConsent) return toast.error(isUk ? 'You must consent to AI processing before continuing.' : 'Tem de consentir o processamento por IA antes de continuar.');
    const ageValue = age.trim() ? Number(age) : null;
    const temperatureValue = temperatureC.trim() ? Number(temperatureC) : null;
    const painValue = painLevel.trim() ? Number(painLevel) : null;
    if (ageValue !== null && (!Number.isInteger(ageValue) || ageValue < 0 || ageValue > 120)) {
      return toast.error(isUk ? 'Enter an age between 0 and 120.' : 'Confirma a idade entre 0 e 120 anos.');
    }
    if (temperatureValue !== null && (!Number.isFinite(temperatureValue) || temperatureValue < 30 || temperatureValue > 45)) {
      return toast.error(isUk ? 'Enter a temperature between 30 and 45 °C.' : 'Confirma a temperatura entre 30 e 45 °C.');
    }
    if (painValue !== null && (!Number.isInteger(painValue) || painValue < 0 || painValue > 10)) {
      return toast.error(isUk ? 'Enter a pain score between 0 and 10.' : 'Indica a intensidade da dor entre 0 e 10.');
    }
    const fallbackSymptoms = [
      symptoms,
      additionalContext,
      temperatureValue !== null ? `${temperatureValue >= 40 ? 'febre alta' : 'temperatura'} ${temperatureValue} °C` : '',
      painValue !== null && painValue >= 9 ? 'dor intensa' : '',
    ].filter(Boolean).join('\n');
    setLoading(true);
    setResult(null);
    const requestController = new AbortController();
    const requestTimeout = setTimeout(() => requestController.abort(), TRIAGE_CLIENT_TIMEOUT_MS);
    try {
      const { data, error } = await supabase.functions.invoke('ai-triage', {
        body: {
          symptoms,
          age: ageValue,
          duration,
          temperatureC: temperatureValue,
          painLevel: painValue,
          additionalContext: additionalContext.trim(),
          country: countryCode,
          includeRegionalContext,
          ...(includeRegionalContext && coordinates ? { regionalLocation: {
            latitude: Math.round(coordinates.latitude * 10) / 10,
            longitude: Math.round(coordinates.longitude * 10) / 10,
            city: coordinatesSource === 'device' ? '' : city,
          } } : {}),
        },
        signal: requestController.signal,
      });

      let triageData: TriageResult | null = null;

      if (error || !data || data.error) {
        // Fallback local quando o serviço de triagem não responde.
        logger.warn('Edge Function ai-triage falhou, usando fallback local:', error || data?.error);
        toast.info(isUk
          ? "Advanced assessment is temporarily unavailable. Showing basic safety guidance."
          : "Assistente IA indisponível — a usar modo local seguro", {
          icon: <Sparkles className="h-4 w-4" />,
        });
        triageData = (await triageLocalFallback(
          fallbackSymptoms,
          ageValue,
          duration || null,
          countryCode,
        )) as TriageResult;
      } else {
        triageData = data as TriageResult;
      }

      setResult(triageData);
      if (!isUk && triageData?.suggested_specialty) findNearbyDoctors(triageData.suggested_specialty);
      if (!isUk) findNearbyFacilities();
      if (user) {
        await (supabase as any).from('triage_logs').insert({
          patient_id: user.id,
          symptoms,
          age: ageValue,
          duration: duration || null,
          severity: triageData.severity,
          recommendation: triageData.recommendation,
          suggested_specialty: triageData.suggested_specialty,
          ai_response: triageData,
        });
      }
    } catch (error) {
      // Último recurso: fallback local também (garante que triagem nunca falha totalmente)
      try {
        logger.warn('Triage crash, último recurso fallback local:', { error });
        const localResult = await triageLocalFallback(
          fallbackSymptoms,
          ageValue,
          duration || null,
          countryCode,
        );
        setResult(localResult as TriageResult);
        if (localResult.suggested_specialty) findNearbyDoctors(localResult.suggested_specialty);
        toast.warning(isUk
          ? "Advanced assessment is temporarily unavailable. Showing basic safety guidance."
          : "Triagem local aplicada (cloud indisponível)");
      } catch (fallbackError) {
        const detail = fallbackError instanceof Error ? fallbackError.message : '';
        toast.error(isUk
          ? `Basic safety guidance could not be generated. Contact NHS 111, or call 999 or 112 in an emergency. ${detail}`
          : detail || t('common.error'));
      }
    } finally {
      clearTimeout(requestTimeout);
      setLoading(false);
    }
  };

  const speakRecommendation = async () => {
    if (!result || audioLoading) return;
    setAudioLoading(true);
    try {
      if (user) await playElevenLabsSpeech(result.recommendation);
      else await speakText(result.recommendation, locale);
    } catch {
      toast.warning(isUk ? 'Online voice is unavailable; using your device voice.' : 'Voz online indisponível; a usar a voz do dispositivo.');
      await speakText(result.recommendation, locale);
    } finally {
      setAudioLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-background/80 px-4 py-3 backdrop-blur border-b">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> {isUk ? 'Meddy Health' : 'Meddy Consulta'}
          </h1>
          <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">
            {isUk ? 'Health guidance' : 'Triagem Inteligente (VUI)'}
          </p>
        </div>
        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-black uppercase">
          {isUk ? 'NVIDIA AI' : 'NVIDIA IA'}
        </Badge>
      </header>

      <section className="p-4 pb-28 space-y-6 max-w-2xl mx-auto">
        <Card className="p-4 bg-destructive/10 border-destructive/20 flex gap-3 items-start">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          <div className="space-y-1">
            <p className="text-xs font-black text-destructive uppercase tracking-widest">
              {isUk ? 'Emergency help' : t('health.urgent')}
            </p>
            <p className="text-[11px] leading-relaxed">
              {isUk
                ? 'If you may be in immediate danger, call 999 or 112 now. Do not wait for this assessment. For urgent medical advice that is not an emergency, contact NHS 111.'
                : t('health.triage_emergency_warning', { number: t('health.emergency_call') })}
            </p>
          </div>
        </Card>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {isUk
            ? 'This tool does not provide a diagnosis and cannot replace a qualified healthcare professional, your GP, the NHS or emergency services.'
            : 'Esta ferramenta não fornece um diagnóstico e não substitui um profissional de saúde qualificado.'}
        </p>

        <Card className="p-5 space-y-5 shadow-premium border-none relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Stethoscope className="h-24 w-24" />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                {isUk ? 'Describe your symptoms' : t('health.symptoms_label')}
              </Label>
              <button
                onClick={toggleRecording}
                aria-label={isUk
                  ? (isRecording ? 'Stop recording' : 'Describe symptoms by voice')
                  : (isRecording ? t('health.stop_recording') : t('health.start_recording'))}
                aria-pressed={isRecording}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full transition-all text-[10px] font-black uppercase tracking-tighter",
                  isRecording ? "bg-destructive text-white animate-pulse" : "bg-primary/10 text-primary"
                )}
              >
                {isRecording ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                {isRecording ? `... ${recordingTime}s` : isUk ? 'Speak symptoms' : t('home.meddy_consulta')}
              </button>
            </div>
            <div className="relative">
              <Textarea
                rows={4}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder={isUk ? 'For example: I have had a headache for two days…' : t('health.symptoms_placeholder')}
                className="rounded-2xl border-2 focus:border-primary/50 transition-all resize-none text-sm leading-relaxed p-4"
              />
              <AnimatePresence>
                {isRecording && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-primary/5 backdrop-blur-[2px] rounded-2xl flex items-center justify-center"
                  >
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(i => (
                        <motion.div
                          key={i}
                          animate={{ height: [10, 30, 10] }}
                          transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                          className="w-1 bg-primary rounded-full"
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                {isUk ? 'Age' : t('health.age_label')}
              </Label>
              <Input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder={isUk ? 'e.g. 30' : 'Ex: 30'}
                className="h-12 rounded-xl border-2"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                {isUk ? 'How long have you had these symptoms?' : t('health.duration_label')}
              </Label>
              <Input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder={isUk ? 'e.g. 2 days' : 'Ex: 2 dias'}
                className="h-12 rounded-xl border-2"
              />
            </div>
          </div>

          <details className="space-y-3 border-t pt-4">
            <summary className="cursor-pointer text-xs font-bold text-muted-foreground">
              {isUk ? 'Additional information (optional)' : 'Dados complementares (opcional)'}
            </summary>
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    {isUk ? 'Temperature (°C)' : 'Temperatura (°C)'}
                  </Label>
                  <Input type="number" min="30" max="45" step="0.1" inputMode="decimal" value={temperatureC} onChange={(e) => setTemperatureC(e.target.value)} placeholder="38.5" className="h-12 rounded-xl border-2" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    {isUk ? 'Pain (0–10)' : 'Dor (0–10)'}
                  </Label>
                  <Input type="number" min="0" max="10" step="1" inputMode="numeric" value={painLevel} onChange={(e) => setPainLevel(e.target.value)} placeholder={isUk ? '0 to 10' : '0 a 10'} className="h-12 rounded-xl border-2" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                  {isUk ? 'Other relevant information' : 'Outros dados importantes'}
                </Label>
                <Textarea
                  rows={3}
                  maxLength={1200}
                  value={additionalContext}
                  onChange={(e) => setAdditionalContext(e.target.value)}
                  placeholder={isUk
                    ? 'Known conditions, allergies, medicines or pregnancy…'
                    : 'Doenças conhecidas, alergias, medicamentos em uso ou gravidez…'}
                  className="resize-none rounded-xl border-2 text-sm"
                />
              </div>
            </div>
          </details>

          <div className="space-y-3 rounded-2xl border bg-muted/30 p-4">
            {/* AI Consent - Required before sending symptoms to AI */}
            <div className="flex items-start gap-3">
              <Checkbox id="ai-consent" checked={aiConsent} onCheckedChange={value => setAiConsent(value === true)} disabled={loading} className="mt-1" />
              <div className="space-y-1">
                <Label htmlFor="ai-consent" className="cursor-pointer font-semibold">
                  {isUk ? 'Consent to AI symptom analysis (required)' : 'Consentir análise de sintomas por IA (obrigatório)'}
                </Label>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {isUk 
                    ? 'Your symptoms will be sent to NVIDIA AI for assessment. No personal identifiers are included. Data is not stored beyond the session. You can use local fallback mode without AI.'
                    : 'Os seus sintomas serão enviados para a IA da NVIDIA para avaliação. Nenhum identificador pessoal é incluído. Os dados não são guardados além da sessão. Pode usar o modo local sem IA.'
                  }
                </p>
              </div>
            </div>
            
            <div className="border-t my-3" />
            
            {/* Regional Context - Optional */}
            <div className="flex items-start gap-3">
              <Checkbox id="regional-context" checked={includeRegionalContext} onCheckedChange={value => setIncludeRegionalContext(value === true)} disabled={loading || !user} className="mt-1" />
              <div className="space-y-1">
                <Label htmlFor="regional-context" className="cursor-pointer font-semibold">
                  {isUk ? 'Use regional context (optional)' : 'Usar contexto regional (opcional)'}
                </Label>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {isUk ? 'Google weather, air quality and pollen, when available. Only an approximate location is sent to Google, never your symptoms. These data do not establish a diagnosis or a local outbreak.'
                    : 'Clima, qualidade do ar e pólen da Google, quando disponíveis. Só a localização aproximada é enviada à Google, nunca os sintomas. Estes dados não confirmam um diagnóstico nem um surto local.'}
                </p>
              </div>
            </div>
            {!user && <p className="text-xs text-muted-foreground">{isUk ? 'Sign in to enable this extra; ordinary triage remains available.' : 'Entre na sua conta para ativar este extra; a triagem normal continua disponível.'}</p>}
            {includeRegionalContext && <div className="space-y-2 border-t pt-3">
              <p className="text-xs font-medium">{isUk ? 'Approximate area: ' : 'Zona aproximada: '}{coordinatesSource === 'device' ? (isUk ? 'device location' : 'localização do dispositivo') : city}</p>
              <Button type="button" variant="outline" size="sm" onClick={requestLocation} disabled={locationLoading || loading}>
                <MapPin className="mr-2 h-3 w-3" />{locationLoading ? (isUk ? 'Locating…' : 'A localizar…') : (isUk ? 'Use my location' : 'Usar a minha localização')}
              </Button>
              {locationError && <p role="status" className="text-xs text-muted-foreground">{locationError}</p>}
              {!coordinates && <p className="text-xs text-muted-foreground">{isUk ? 'No coordinates are available; triage will continue without environmental data.' : 'Sem coordenadas disponíveis; a triagem continuará sem dados ambientais.'}</p>}
            </div>}
          </div>

          <Button
            className="w-full h-14 rounded-2xl font-black text-lg shadow-premium group"
            onClick={run}
            disabled={loading || isRecording}
            aria-label={isUk ? 'Get health guidance' : t('health.analyze_symptoms')}
            aria-busy={loading}
          >
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <span className="flex items-center gap-2">
                {isUk ? 'Get guidance' : t('health.analyze_symptoms')} <Sparkles className="h-5 w-5 group-hover:scale-110 transition-transform" />
              </span>
            )}
          </Button>
        </Card>

        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <Card className="p-6 space-y-4 border-none shadow-premium relative overflow-hidden">
                <div className={cn("absolute top-0 left-0 w-full h-1.5", sevColor[result.severity]?.split(' ')[0] || 'bg-muted')} />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-500" />
                    <p className="text-xs uppercase font-black tracking-widest text-muted-foreground">
                      {isUk ? 'Health guidance' : t('health.triage_report')}
                    </p>
                  </div>
                  <Badge className={cn("rounded-full px-3 py-1 font-black uppercase text-[9px] tracking-widest", sevColor[result.severity] ?? 'bg-muted')}>
                    {isUk ? 'Priority' : t('health.severity_label')}: {isUk
                      ? ({ baixa: 'Lower', moderada: 'Moderate', alta: 'Urgent', 'emergência': 'Emergency' }[result.severity] ?? result.severity)
                      : result.severity}
                  </Badge>
                </div>

                {result.regional_context && <RegionalContextDetails context={result.regional_context} english={isUk} />}

                <div className="space-y-3">
                  {result.summary && (
                    <p className="text-sm leading-relaxed text-foreground/90">{result.summary}</p>
                  )}

                  <div className="flex justify-between items-start gap-4">
                    <p className="text-sm font-medium leading-relaxed italic text-foreground/90">
                      "{result.recommendation}"
                    </p>
                    <Button variant="ghost" size="icon" className="shrink-0 rounded-full bg-muted/50" onClick={speakRecommendation} disabled={audioLoading} aria-label={isUk ? 'Listen to recommendation' : 'Ouvir recomendação'}>
                      {audioLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
                    </Button>
                  </div>

                  {result.red_flags && result.red_flags.length > 0 && (
                    <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-4">
                      <p className="text-[10px] font-black text-destructive uppercase tracking-widest mb-2 flex items-center gap-2">
                        <AlertTriangle className="h-3 w-3" /> {isUk
                          ? 'Important symptoms — seek medical advice'
                          : t('health.recent_triage_title')}
                      </p>
                      <ul className="space-y-1.5">
                        {result.red_flags.map((r, i) => (
                          <li key={i} className="text-xs flex items-start gap-2 text-foreground/80">
                            <span className="h-1.5 w-1.5 rounded-full bg-destructive mt-1.5 shrink-0" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.follow_up_questions && result.follow_up_questions.length > 0 && (
                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                      <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-primary">
                        {isUk ? 'Questions that may help clarify' : 'Perguntas que ajudam a esclarecer'}
                      </p>
                      <ul className="space-y-1.5">
                        {result.follow_up_questions.map((question, index) => (
                          <li key={index} className="text-xs text-foreground/80">{question}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.self_care && result.self_care.length > 0 && (
                    <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-4">
                      <p className="text-[10px] font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <HeartPulse className="h-3 w-3" /> {isUk ? 'Self-care while seeking advice' : 'Cuidados antes da consulta'}
                      </p>
                      <ul className="space-y-1.5">
                        {result.self_care.map((r, i) => (
                          <li key={i} className="text-xs flex items-start gap-2 text-foreground/80">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.possible_causes && result.possible_causes.length > 0 && (
                    <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4">
                      <p className="text-[10px] font-black text-amber-700 dark:text-amber-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <Lightbulb className="h-3 w-3" /> {isUk ? 'Possible explanations (not a diagnosis)' : 'Hipóteses possíveis (não é diagnóstico)'}
                      </p>
                      <ul className="space-y-1.5">
                        {result.possible_causes.map((c, i) => (
                          <li key={i} className="text-xs flex items-center justify-between gap-2 text-foreground/80">
                            <span>{c.name}</span>
                            {c.likelihood && (
                              <Badge variant="outline" className="text-[9px] uppercase font-black">
                                {c.likelihood}
                              </Badge>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.when_to_seek_help && (
                    <div className="text-[11px] text-muted-foreground italic border-l-2 border-primary/40 pl-3">
                      <strong className="not-italic text-foreground/80">
                        {isUk ? 'When to seek urgent help: ' : 'Quando procurar urgência: '}
                      </strong>
                      {result.when_to_seek_help}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mb-0.5">
                      {isUk ? 'Suggested service' : t('health.suggested_specialty_label')}
                    </p>
                    <p className="font-black text-lg text-primary">{result.suggested_specialty}</p>
                  </div>
                  {isUk ? (
                    <a
                      className="rounded-xl bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground shadow-md"
                      href="https://www.nhs.uk/nhs-services/gps/how-to-register-with-a-gp-surgery/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      How to find a GP
                    </a>
                  ) : (
                    <Button className="rounded-xl font-bold bg-secondary hover:bg-secondary/90 shadow-md" onClick={() => navigate('/health/doctors')}>
                      {t('health.book_doctor')}
                    </Button>
                  )}
                </div>

                {(result as TriageResult)._provider && (
                  <div className="text-[10px] text-muted-foreground/70 flex items-center gap-1.5 pt-1">
                    <Sparkles className="h-3 w-3" />
                    <span>
                      {isUk ? 'Source: ' : 'Fonte: '}{(result as TriageResult)._provider === 'nvidia_nim'
                        ? (isUk ? 'NVIDIA AI' : 'NVIDIA IA')
                        : (result as TriageResult)._provider === 'local_rules'
                          ? (isUk ? 'Basic safety rules' : 'Regras clínicas locais')
                          : (result as TriageResult)._provider}
                    </span>
                    {(result as TriageResult)._note && (
                      <span className="italic">— {(result as TriageResult)._note}</span>
                    )}
                  </div>
                )}
                {isUk && (
                  <p className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                    This guidance is not a diagnosis and cannot replace a qualified healthcare professional, your GP,
                    the NHS or emergency services. Call 999 or 112 if anyone is in immediate danger.
                  </p>
                )}
              </Card>

              {isUk && (
                <Card className="space-y-3 border-teal-500/30 bg-teal-500/5 p-4">
                  <p className="text-sm font-bold">NHS services</p>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <a className="font-semibold text-primary underline" href="https://111.nhs.uk/" target="_blank" rel="noopener noreferrer">
                      NHS 111 online (non-emergency)
                    </a>
                    <a className="font-semibold text-destructive underline" href="tel:999">
                      Call 999 for an emergency
                    </a>
                  </div>
                </Card>
              )}

              {nearbyDoctors.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">{t('health.available_specialists')}</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {nearbyDoctors.map((d: any) => (
                      <Card
                        key={d.id}
                        className="p-3 cursor-pointer hover:border-primary/30 transition-all group"
                        onClick={() => navigate(`/health/book/${d.id}`)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                            <Stethoscope className="h-6 w-6 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm flex items-center gap-1 truncate">
                              Dr(a). {d.profiles?.full_name || t('common.doctor')}
                              {d.is_verified && <CheckCircle2 className="h-3 w-3 text-primary" />}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">
                              {d.medical_specialties?.name || t('doctor_register.specialty_placeholder')}
                              {d._dist != null && ` · ${d._dist.toFixed(1)} km`}
                            </p>
                          </div>
                          <Button size="sm" variant="ghost" className="rounded-lg group-hover:bg-primary group-hover:text-white transition-colors">
                            {t('health.reserve')}
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {(nearbyFacilities.hospitals.length + nearbyFacilities.clinics.length + nearbyFacilities.pharmacies.length) > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Instituições próximas</h3>
                  {[
                    { key: 'hospitals', label: 'Hospitais', icon: Hospital, items: nearbyFacilities.hospitals, color: 'text-destructive bg-destructive/10' },
                    { key: 'clinics', label: 'Clínicas', icon: Building2, items: nearbyFacilities.clinics, color: 'text-primary bg-primary/10' },
                    { key: 'pharmacies', label: 'Farmácias', icon: Pill, items: nearbyFacilities.pharmacies, color: 'text-secondary bg-secondary/10' },
                  ].filter(g => g.items.length > 0).map((g) => {
                    const Icon = g.icon;
                    return (
                      <div key={g.key} className="space-y-1.5">
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70 ml-1">{g.label}</p>
                        {g.items.map((f: any) => (
                          <Card key={f.id} className="p-3 hover:border-primary/30 transition-all">
                            <div className="flex items-center gap-3">
                              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", g.color)}>
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm truncate">{f.name}</p>
                                <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
                                  <MapPin className="h-2.5 w-2.5" />
                                  {f.city || f.address || '—'}
                                  {f._dist != null && ` · ${f._dist.toFixed(1)} km`}
                                </p>
                              </div>
                              {f.phone && (
                                <Button size="icon" variant="outline" className="h-8 w-8 rounded-full shrink-0" asChild>
                                  <a href={`tel:${f.phone}`}><Phone className="h-3.5 w-3.5" /></a>
                                </Button>
                              )}
                              {f.latitude && f.longitude && (
                                <Button size="icon" variant="outline" className="h-8 w-8 rounded-full shrink-0" asChild>
                                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${f.latitude},${f.longitude}`} target="_blank" rel="noopener"><MapPin className="h-3.5 w-3.5" /></a>
                                </Button>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
