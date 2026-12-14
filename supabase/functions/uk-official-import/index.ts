import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import Papa from 'npm:papaparse@5.4.1';
import { currentUser } from '../_shared/requestAuth.ts';
import { SOURCES, mapOdsRow, mapPharmacyRow, mapScotlandRow } from './policy.ts';
const schema = z.object({ dataset: z.enum(['gp','ni_gp','nhs_sites','pharmacy','scot_gp','scot_hospitals','scot_dispensers']), offset: z.number().int().min(0).max(100000).default(0), limit: z.number().int().min(1).max(5000).default(5000) }).strict();
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const identity = await currentUser(req);
    if (!identity) return json({ error: 'Sign in required' }, 401);
    const { data: admin, error: roleError } = await identity.client.rpc('has_role', { _user_id: identity.user.id, _role: 'admin' });
    if (roleError || admin !== true) return json({ error: 'Administrator access required' }, 403);
    let input;
    try { input = schema.safeParse(await req.json()); } catch { return json({ error: 'Invalid body' }, 400); }
    if (!input.success) return json({ error: 'Invalid dataset or batch size' }, 400);
    const { dataset, offset, limit } = input.data;
    const source = SOURCES[dataset];
    const response = await fetch(source.url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) return json({ error: `Official source unavailable (${response.status})` }, 502);
    const text = await response.text();
    if (text.length > 20000000 || text.trimStart().startsWith('<')) return json({ error: 'Official source did not return the expected CSV' }, 502);
    // Keep only the requested batch, not 46,000 parsed rows and a second full mapped copy.
    const batch: any[] = [];
    const seen = new Set<string>();
    let total = 0;
    let formatError = false;
    Papa.parse(text, {
      header: dataset === 'pharmacy' || dataset.startsWith('scot_'), skipEmptyLines: true,
      step: (result: any, parser: any) => {
        if (result.errors.length || (dataset === 'pharmacy' && !result.meta.fields?.includes('PHARMACY_ODS_CODE_F_CODE'))) {
          formatError = true; parser.abort(); return;
        }
        const row = result.data;
        const mapped = dataset === 'pharmacy' ? mapPharmacyRow(row)
          : dataset.startsWith('scot_') ? mapScotlandRow(row, dataset as 'scot_gp' | 'scot_hospitals' | 'scot_dispensers')
          : mapOdsRow(row, dataset as 'gp' | 'ni_gp' | 'nhs_sites');
        if (!mapped || seen.has(mapped.id)) return;
        seen.add(mapped.id);
        if (total >= offset && batch.length < limit) batch.push(mapped);
        total++;
      },
    });
    if (formatError) return json({ error: 'Official CSV format changed; import stopped safely' }, 502);
    if (!total) return json({ error: 'Official source returned no valid institutions; existing catalogue was preserved' }, 502);
    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const importedAt = new Date().toISOString();
    for (let i = 0; i < batch.length; i += 500) {
      const { error } = await client.from('uk_official_institutions').upsert(batch.slice(i, i + 500).map(row => ({ ...row, imported_at: importedAt })), { onConflict: 'id' });
      if (error) throw error;
    }
    return json({ dataset, imported: batch.length, total, nextOffset: offset + batch.length < total ? offset + batch.length : null, coverage: source.coverage });
  } catch (error) {
    console.error('UK official import failed', error instanceof Error ? error.message : 'Import error');
    return json({ error: 'Official import failed. Existing catalogue was preserved; retry the same batch.' }, 503);
  }
});
