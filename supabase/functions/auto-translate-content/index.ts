import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { nvidiaTranslate } from '../_shared/nvidia.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apiKey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Admin-only endpoint
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (claimsErr || !claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Verify admin role
    const { data: roles } = await supabaseClient
      .from('user_roles').select('role').eq('user_id', claims.claims.sub).eq('role', 'admin').maybeSingle();
    if (!roles) {
      return new Response(JSON.stringify({ error: 'forbidden: admin only' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Allow-list of translatable fields
    const ALLOWED_FIELDS: Record<string, string[]> = {
      stores: ['name', 'description'],
      clinics: ['name', 'description'],
      hospitals: ['name', 'description'],
      products: ['name', 'description'],
      medical_specialties: ['name', 'description'],
      achievements: ['name', 'description'],
    };

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const { table_name, record_id, column_name, source_text, source_lang, target_locales } = body as Record<string, unknown>

    if (typeof source_text !== 'string' || source_text.trim().length === 0 || source_text.length > 5000 || typeof record_id !== 'string' || record_id.length > 200 || !Array.isArray(target_locales) || target_locales.length < 1 || target_locales.length > 12 || !target_locales.every((locale) => typeof locale === 'string' && /^[a-zA-Z0-9_-]{2,24}$/.test(locale))) {
      throw new Error('Missing source_text or target_locales')
    }
    const locales = target_locales as string[]
    if (typeof table_name !== 'string' || typeof column_name !== 'string' || !ALLOWED_FIELDS[table_name]?.includes(column_name)) {
      return new Response(JSON.stringify({ error: 'field_not_translatable' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const translations: Array<{ locale: string; translated_text: string }> = []

    for (const locale of locales) {
      const translated_text = await nvidiaTranslate(source_text, typeof source_lang === 'string' ? source_lang : 'pt', locale)

      const { error: upsertError } = await supabaseClient
        .from('content_translations')
        .upsert({
          table_name,
          record_id,
          column_name,
          locale,
          translated_text,
          is_auto_translated: true
        }, {
          onConflict: 'table_name,record_id,column_name,locale'
        })

      if (upsertError) throw upsertError
      translations.push({ locale, translated_text })
    }

    return new Response(
      JSON.stringify({ ok: true, translations }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
