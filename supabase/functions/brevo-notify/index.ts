import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { isAdminOrInternal } from '../_shared/requestAuth.ts';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/brevo';
const SENDER = 'MedWalletMZ';

// Messages go only to a registered account; the browser never chooses the phone number or address.
const notifyRequest = z.discriminatedUnion('channel', [
  z.object({ channel: z.literal('sms'), userId: z.string().uuid(), content: z.string().trim().min(1).max(500) }).strict(),
  z.object({ channel: z.literal('email'), userId: z.string().uuid(),
    subject: z.string().trim().min(1).max(150).regex(/^[^\r\n]+$/), message: z.string().trim().min(1).max(5000) }).strict(),
]);

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    if (!await isAdminOrInternal(req)) return json({ error: 'Acesso administrativo necessário' }, 403);

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    const brevoKey = Deno.env.get('BREVO_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!lovableApiKey || !brevoKey || !supabaseUrl || !serviceKey) return json({ error: 'Brevo não configurado no servidor' }, 500);

    const parsed = notifyRequest.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'Pedido inválido', fields: parsed.error.flatten().fieldErrors }, 400);
    const input = parsed.data;

    const service = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { data: account, error: accountError } = await service.auth.admin.getUserById(input.userId);
    if (accountError || !account?.user) return json({ error: 'Utilizador não encontrado' }, 404);

    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${lovableApiKey}`, 'X-Connection-Api-Key': brevoKey };
    let response: Response;
    if (input.channel === 'sms') {
      const { data: profile } = await service.from('profiles').select('phone')
        .or(`user_id.eq.${input.userId},id.eq.${input.userId}`).limit(1).maybeSingle();
      const recipient = String(profile?.phone ?? account.user.phone ?? '').replace(/[\s()-]/g, '');
      if (!/^\+?[0-9]{8,15}$/.test(recipient)) return json({ error: 'Este utilizador não tem um telefone válido registado' }, 422);
      response = await fetch(`${GATEWAY_URL}/transactionalSMS/sms`, {
        method: 'POST', headers, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ sender: SENDER, recipient, content: input.content, type: 'transactional' }),
      });
    } else {
      const toEmail = account.user.email;
      if (!toEmail) return json({ error: 'Este utilizador não tem email registado' }, 422);
      // The message is sent as plain text inside the platform template, never as browser-supplied HTML.
      const htmlContent = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1f2937">${escapeHtml(input.message).replace(/\n/g, '<br>')}</div>`;
      response = await fetch(`${GATEWAY_URL}/smtp/email`, {
        method: 'POST', headers, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ sender: { name: 'MedWallet MZ', email: 'noreply@medwalletmz.online' },
          to: [{ email: toEmail }], subject: input.subject, htmlContent }),
      });
    }

    if (!response.ok) {
      console.error(`Brevo ${input.channel} failed [${response.status}]: ${await response.text()}`);
      return json({ error: input.channel === 'sms' ? 'Falha ao enviar SMS' : 'Falha ao enviar email via Brevo', status: response.status }, 502);
    }
    return json({ ok: true });
  } catch (err) {
    console.error('brevo-notify error:', err instanceof Error ? err.name : 'UnknownError');
    return json({ error: 'Serviço de mensagens indisponível' }, 500);
  }
});
