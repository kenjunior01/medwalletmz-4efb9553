import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { nvidiaTranslate } from '../_shared/nvidia.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST obrigatório' }), { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return new Response(JSON.stringify({ error: 'Pedido inválido' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const { text, target_lang, source_lang } = body as Record<string, unknown>;
    if (typeof text !== 'string' || text.trim().length === 0 || text.length > 5000 || typeof target_lang !== 'string' || target_lang.length > 24) {
      return new Response(JSON.stringify({ error: 'Texto ou idioma inválido' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const translatedText = await nvidiaTranslate(text, typeof source_lang === 'string' ? source_lang : 'auto', target_lang);
    return new Response(JSON.stringify({ translatedText, status: 'success' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Erro de tradução' }), {
      status: 502,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});