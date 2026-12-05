import { supabase } from '@/integrations/supabase/client';

export async function sendBrevoSms(recipient: string, content: string, sender = 'MedWalletMZ') {
  const { data, error } = await supabase.functions.invoke('brevo-notify', {
    body: { channel: 'sms', recipient, content, sender },
  });
  if (error) throw error;
  return data as { ok: boolean; result?: unknown };
}

export async function sendBrevoEmail(toEmail: string, subject: string, htmlContent: string) {
  const { data, error } = await supabase.functions.invoke('brevo-notify', {
    body: { channel: 'email', toEmail, subject, htmlContent },
  });
  if (error) throw error;
  return data as { ok: boolean; result?: unknown };
}