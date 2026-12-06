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
}

const sevColor: Record<string, string> = {
  baixa: 'bg-pharmacy text-pharmacy-foreground',
  moderada: 'bg-warning text-warning-foreground',
  alta: 'bg-destructive text-destructive-foreground',
  'emergência': 'bg-destructive text-destructive-foreground animate-pulse',
};

export default function Triage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, locale } = useCountry();
  const { coordinates, calculateDistance, countryCode } = useLocation();
  const [symptoms, setSymptoms] = useState('');
  const [age, setAge] = useState('');
  const [duration, setDuration] = useState('');
  const [temperatureC, setTemperatureC] = useState('');
  const [painLevel, setPainLevel] = useState('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [result, setResult] = useState<TriageResult | null>(null);
  const [nearbyDoctors, setNearbyDoctors] = useState<any[]>([]);
  const [nearbyFacilities, setNearbyFacilities] = useState<{ hospitals: any[]; clinics: any[]; pharmacies: any[] }>({ hospitals: [], clinics: [], pharmacies: [] });
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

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
      toast.info(t('health.listening'), { description: t('health.listening_description') });

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        toast.error(t('health.stt_not_supported'));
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
        toast.success(t('health.audio_transcribed'));
      };

      recognition.onerror = (event: any) => {
        logger.error("Erro no reconhecimento de voz:", event.error);
        setIsRecording(false);
        toast.error(t('health.audio_error') + event.error);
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
    if (!symptoms.trim()) return toast.error(t('doctor_register.required_fields_error'));
    const ageValue = age.trim() ? Number(age) : null;
    const temperatureValue = temperatureC.trim() ? Number(temperatureC) : null;
    const painValue = painLevel.trim() ? Number(painLevel) : null;
    if (ageValue !== null && (!Number.isInteger(ageValue) || ageValue < 0 || ageValue > 120)) {
      return toast.error('Confirma a idade entre 0 e 120 anos.');
    }
    if (temperatureValue !== null && (!Number.isFinite(temperatureValue) || temperatureValue < 30 || temperatureValue > 45)) {
      return toast.error('Confirma a temperatura entre 30 e 45 °C.');
    }
    if (painValue !== null && (!Number.isInteger(painValue) || painValue < 0 || painValue > 10)) {
      return toast.error('Indica a intensidade da dor entre 0 e 10.');
    }
    const fallbackSymptoms = [
      symptoms,
      additionalContext,
      temperatureValue !== null ? `${temperatureValue >= 40 ? 'febre alta' : 'temperatura'} ${temperatureValue} °C` : '',
      painValue !== null && painValue >= 9 ? 'dor intensa' : '',
    ].filter(Boolean).join('\n');
    setLoading(true);
    setResult(null);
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
        },
      });

      let triageData: TriageResult | null = null;

      if (error || !data || data.error) {
        // Fallback local quando o serviço de triagem não responde.
        logger.warn('Edge Function ai-triage falhou, usando fallback local:', error || data?.error);
        toast.info("Assistente IA indisponível — a usar modo local seguro", {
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
      if (triageData?.suggested_specialty) findNearbyDoctors(triageData.suggested_specialty);
      findNearbyFacilities();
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
    } catch (e: any) {
      // Último recurso: fallback local também (garante que triagem nunca falha totalmente)
      try {
        logger.warn('Triage crash, último recurso fallback local:', { error: e });
        const localResult = await triageLocalFallback(
          fallbackSymptoms,
          ageValue,
          duration || null,
          countryCode,
        );
        setResult(localResult as TriageResult);
        if (localResult.suggested_specialty) findNearbyDoctors(localResult.suggested_specialty);
        toast.warning("Triagem local aplicada (cloud indisponível)");
      } catch (e2: any) {
        toast.error(e2.message ?? t('common.error'));
      }
    } finally {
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
      toast.warning('Voz online indisponível; a usar a voz do dispositivo.');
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
            <Sparkles className="h-4 w-4 text-primary" /> Meddy Consulta
          </h1>
          <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">Triagem Inteligente (VUI)</p>
        </div>
        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-black uppercase">
          NVIDIA IA
        </Badge>
      </header>

      <section className="p-4 pb-28 space-y-6 max-w-2xl mx-auto">
        <Card className="p-4 bg-destructive/10 border-destructive/20 flex gap-3 items-start">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          <div className="space-y-1">
            <p className="text-xs font-black text-destructive uppercase tracking-widest">{t('health.urgent')}</p>
            <p className="text-[11px] leading-relaxed">
              {t('health.triage_emergency_warning', { number: t('health.emergency_call') })}
            </p>
          </div>
        </Card>

        <Card className="p-5 space-y-5 shadow-premium border-none relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Stethoscope className="h-24 w-24" />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">{t('health.symptoms_label')}</Label>
              <button
                onClick={toggleRecording}
                aria-label={isRecording ? t('health.stop_recording') : t('health.start_recording')}
                aria-pressed={isRecording}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full transition-all text-[10px] font-black uppercase tracking-tighter",
                  isRecording ? "bg-destructive text-white animate-pulse" : "bg-primary/10 text-primary"
                )}
              >
                {isRecording ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                {isRecording ? `... ${recordingTime}s` : t('home.meddy_consulta')}
              </button>
            </div>
            <div className="relative">
              <Textarea
                rows={4}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder={t('health.symptoms_placeholder')}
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
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">{t('health.age_label')}</Label>
              <Input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Ex: 30"
                className="h-12 rounded-xl border-2"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">{t('health.duration_label')}</Label>
              <Input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="Ex: 2 dias"
                className="h-12 rounded-xl border-2"
              />
            </div>
          </div>

          <details className="space-y-3 border-t pt-4">
            <summary className="cursor-pointer text-xs font-bold text-muted-foreground">Dados complementares (opcional)</summary>
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Temperatura (°C)</Label>
                  <Input type="number" min="30" max="45" step="0.1" inputMode="decimal" value={temperatureC} onChange={(e) => setTemperatureC(e.target.value)} placeholder="38.5" className="h-12 rounded-xl border-2" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Dor (0–10)</Label>
                  <Input type="number" min="0" max="10" step="1" inputMode="numeric" value={painLevel} onChange={(e) => setPainLevel(e.target.value)} placeholder="0 a 10" className="h-12 rounded-xl border-2" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Outros dados importantes</Label>
                <Textarea
                  rows={3}
                  maxLength={1200}
                  value={additionalContext}
                  onChange={(e) => setAdditionalContext(e.target.value)}
                  placeholder="Doenças conhecidas, alergias, medicamentos em uso ou gravidez…"
                  className="resize-none rounded-xl border-2 text-sm"
                />
              </div>
            </div>
          </details>

          <Button
            className="w-full h-14 rounded-2xl font-black text-lg shadow-premium group"
            onClick={run}
            disabled={loading || isRecording}
            aria-label={t('health.analyze_symptoms')}
            aria-busy={loading}
          >
            {loading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <span className="flex items-center gap-2">
                {t('health.analyze_symptoms')} <Sparkles className="h-5 w-5 group-hover:scale-110 transition-transform" />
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
                    <p className="text-xs uppercase font-black tracking-widest text-muted-foreground">{t('health.triage_report')}</p>
                  </div>
                  <Badge className={cn("rounded-full px-3 py-1 font-black uppercase text-[9px] tracking-widest", sevColor[result.severity] ?? 'bg-muted')}>
                    {t('health.severity_label')}: {result.severity}
                  </Badge>
                </div>

                <div className="space-y-3">
                  {result.summary && (
                    <p className="text-sm leading-relaxed text-foreground/90">{result.summary}</p>
                  )}

                  <div className="flex justify-between items-start gap-4">
                    <p className="text-sm font-medium leading-relaxed italic text-foreground/90">
                      "{result.recommendation}"
                    </p>
                    <Button variant="ghost" size="icon" className="shrink-0 rounded-full bg-muted/50" onClick={speakRecommendation} disabled={audioLoading} aria-label="Ouvir recomendação">
                      {audioLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
                    </Button>
                  </div>

                  {result.red_flags && result.red_flags.length > 0 && (
                    <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-4">
                      <p className="text-[10px] font-black text-destructive uppercase tracking-widest mb-2 flex items-center gap-2">
                        <AlertTriangle className="h-3 w-3" /> {t('health.recent_triage_title')}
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
                      <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-primary">Perguntas que ajudam a esclarecer</p>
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
                        <HeartPulse className="h-3 w-3" /> Cuidados antes da consulta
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
                        <Lightbulb className="h-3 w-3" /> Hipóteses possíveis (não é diagnóstico)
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
                      <strong className="not-italic text-foreground/80">Quando procurar urgência: </strong>
                      {result.when_to_seek_help}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mb-0.5">{t('health.suggested_specialty_label')}</p>
                    <p className="font-black text-lg text-primary">{result.suggested_specialty}</p>
                  </div>
                  <Button className="rounded-xl font-bold bg-secondary hover:bg-secondary/90 shadow-md" onClick={() => navigate('/health/doctors')}>
                    {t('health.book_doctor')}
                  </Button>
                </div>

                {(result as TriageResult)._provider && (
                  <div className="text-[10px] text-muted-foreground/70 flex items-center gap-1.5 pt-1">
                    <Sparkles className="h-3 w-3" />
                    <span>
                      Fonte: {(result as TriageResult)._provider === 'nvidia_nim'
                        ? 'NVIDIA IA'
                        : (result as TriageResult)._provider === 'local_rules'
                          ? 'Regras clínicas locais'
                          : (result as TriageResult)._provider}
                    </span>
                    {(result as TriageResult)._note && (
                      <span className="italic">— {(result as TriageResult)._note}</span>
                    )}
                  </div>
                )}
              </Card>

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
