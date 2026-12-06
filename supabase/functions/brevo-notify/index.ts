import { isAdminOrInternal } from '../_shared/requestAuth.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/brevo';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (!await isAdminOrInternal(req)) return new Response(JSON.stringify({ error: 'Acesso administrativo necessário' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Sessão necessária' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Sessão inválida' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    const brevoKey = Deno.env.get('BREVO_API_KEY');
    if (!lovableApiKey || !brevoKey) {
      return new Response(JSON.stringify({ error: 'Brevo não configurado no servidor' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => null);
    const channel = body?.channel === 'email' ? 'email' : 'sms';

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${lovableApiKey}`,
      'X-Connection-Api-Key': brevoKey,
    };

    if (channel === 'sms') {
      const recipient = typeof body?.recipient === 'string' ? body.recipient.trim() : '';
      const content = typeof body?.content === 'string' ? body.content.trim() : '';
      const sender = typeof body?.sender === 'string' && body.sender.trim() ? body.sender.trim().slice(0, 11) : 'MedWalletMZ';

      if (!recipient || !content || content.length > 500) {
        return new Response(JSON.stringify({ error: 'Destinatário e conteúdo SMS válidos são obrigatórios' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const response = await fetch(`${GATEWAY_URL}/transactionalSMS/sms`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sender, recipient, content, type: 'transactional' }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        console.error(`Brevo SMS failed [${response.status}]: ${errorBody}`);
        return new Response(
          JSON.stringify({ error: 'Falha ao enviar SMS', status: response.status, details: errorBody }),
          { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const result = await response.json();
      return new Response(JSON.stringify({ ok: true, result }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const toEmail = typeof body?.toEmail === 'string' ? body.toEmail.trim() : '';
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
    const htmlContent = typeof body?.htmlContent === 'string' ? body.htmlContent.trim() : '';
    if (!toEmail || !subject || !htmlContent) {
      return new Response(JSON.stringify({ error: 'toEmail, subject e htmlContent são obrigatórios' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const response = await fetch(`${GATEWAY_URL}/smtp/email`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        sender: { name: 'MedWallet MZ', email: 'noreply@medwalletmz.online' },
        to: [{ email: toEmail }],
        subject,
        htmlContent,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`Brevo email failed [${response.status}]: ${errorBody}`);
      return new Response(
        JSON.stringify({ error: 'Falha ao enviar email via Brevo', status: response.status, details: errorBody }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = await response.json();
    return new Response(JSON.stringify({ ok: true, result }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('brevo-notify error:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});