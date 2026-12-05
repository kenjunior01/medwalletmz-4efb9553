import { supabase } from '@/integrations/supabase/client';

export async function playElevenLabsSpeech(text: string, voiceId?: string): Promise<HTMLAudioElement> {
  const { data: { session } } = await supabase.auth.getSession();
  const projectId = import.meta.env['VITE_SUPABASE_PROJECT_ID'] as string | undefined;
  const supabaseUrl = (import.meta.env['VITE_SUPABASE_URL'] as string | undefined)
    ?? (projectId ? `https://${projectId}.supabase.co` : '');
  const anonKey = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] as string | undefined;

  if (!supabaseUrl || !session?.access_token) {
    throw new Error('Inicie sessão para ouvir a leitura por voz.');
  }

  const response = await fetch(`${supabaseUrl}/functions/v1/elevenlabs-tts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...(anonKey ? { apikey: anonKey } : {}),
    },
    body: JSON.stringify({ text: text.slice(0, 2400), voiceId }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(details || `Erro de voz (${response.status})`);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.onended = () => URL.revokeObjectURL(url);
  await audio.play();
  return audio;
}