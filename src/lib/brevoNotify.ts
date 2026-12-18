import { supabase } from '@/integrations/supabase/client';

/** Sends an SMS to a registered user's own phone; the server looks up the number. */
export async function sendBrevoSms(userId: string, content: string) {
  const { data, error } = await supabase.functions.invoke('brevo-notify', {
    body: { channel: 'sms', userId, content },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

/** Sends a plain-text email to a registered user's account address. */
export async function sendBrevoEmail(userId: string, subject: string, message: string) {
  const { data, error } = await supabase.functions.invoke('brevo-notify', {
    body: { channel: 'email', userId, subject, message },
  });
  if (error) throw error;
  return data as { ok: boolean };
}
