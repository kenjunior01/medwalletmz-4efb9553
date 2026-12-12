import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Download, Upload, Sparkles, MapPin, Info, ArrowRight, History, Globe, PawPrint, Hospital, Store as StoreIcon, FlaskConical, Stethoscope, Check } from "@/components/icons/lucide-compat";
import { toast } from 'sonner';
import { normalizeImageUrl } from '@/lib/healthRoutes';
import { useCountry } from '@/contexts/CountryContext';
import { Progress } from '@/components/ui/progress';

type EntityKey = 'pharmacies' | 'clinics' | 'hospitals' | 'doctors';

const TEMPLATES: Record<EntityKey, { table: string; sample: Record<string, any>; required: string[]; notes: string }> = {
  pharmacies: {
    table: 'stores',
    required: ['name', 'city'],
    notes: 'Tipo é fixado como "pharmacy". image_url deve ser link público (PNG/JPG). lat/lng decimais (ex: -25.9692).',
    sample: { name: 'Farmácia Central', city: 'Maputo', address: 'Av. 24 de Julho 123', description: 'Aberta 24h', image_url: 'https://...png', latitude: -25.9692, longitude: 32.5732, delivery_fee: 50, delivery_time: '30-45 min', phone: '+258840000000' },
  },
  clinics: {
    table: 'clinics',
    required: ['name', 'city'],
    notes: 'logo_url deve ser link público. owner_id é preenchido com o admin atual.',
    sample: { name: 'Clínica Saúde+', city: 'Maputo', address: 'Av. Eduardo Mondlane', phone: '+258840000000', email: 'info@clinica.mz', description: 'Clínica geral', logo_url: 'https://...png', latitude: -25.9692, longitude: 32.5732 },
  },
  hospitals: {
    table: 'clinics',
    required: ['name', 'city'],
    notes: 'Hospitais usam a mesma tabela que clínicas; description deve indicar "Hospital".',
    sample: { name: 'Hospital Central de Maputo', city: 'Maputo', address: 'Av. Eduardo Mondlane', phone: '+258840000000', email: 'info@hcm.mz', description: 'Hospital', logo_url: 'https://...png', latitude: -25.9692, longitude: 32.5732 },
  },
  doctors: {
    table: 'doctor_profiles',
    required: ['user_id', 'license_number', 'consultation_fee'],
    notes: 'user_id deve ser um UUID de utilizador existente. languages separadas por vírgula.',
    sample: { user_id: 'uuid-do-utilizador', license_number: 'CRM-12345', consultation_fee: 1500, years_experience: 5, bio: 'Especialista em clínica geral', languages: 'pt,en', avatar_url: 'https://...png', latitude: -25.9692, longitude: 32.5732 },
  },
};

function downloadTemplate(key: EntityKey) {
  const tpl = TEMPLATES[key];
  const ws = XLSX.utils.json_to_sheet([tpl.sample]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, key);
  XLSX.writeFile(wb, `medwallet-${key}-template.xlsx`);
}

export default function AdminImport() {
  const { country } = useCountry();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [cities, setCities] = useState('');
  const [selectedEntities, setSelectedEntities] = useState<string[]>(
    ['pharmacy', 'clinic', 'hospital', 'laboratory', 'veterinary']
  );
  const [progress, setProgress] = useState<{ done: number; total: number; label: string } | null>(null);
  const [tally, setTally] = useState<{ proposed: number; skipped: number; errors: string[] }>({ proposed: 0, skipped: 0, errors: [] });

  // Carregar cidades padrão baseadas no país
  useEffect(() => {
    if (country?.config?.cities) {
      setCities(country.config.cities.slice(0, 5).join(', '));
    } else {
      setCities('');
    }
  }, [country]);

  const ALL_ENTITIES: { id: string; label: string; icon: any; color: string }[] = [
    { id: 'pharmacy',   label: 'Farmácias',      icon: StoreIcon,   color: 'text-emerald-600' },
    { id: 'clinic',     label: 'Clínicas',       icon: Stethoscope, color: 'text-blue-600'    },
    { id: 'hospital',   label: 'Hospitais',      icon: Hospital,    color: 'text-rose-600'    },
    { id: 'laboratory', label: 'Laboratórios',   icon: FlaskConical, color: 'text-amber-600'  },
    { id: 'veterinary', label: 'Veterinárias',   icon: PawPrint,    color: 'text-fuchsia-600' },
  ];

  const toggleEntity = (id: string) => {
    setSelectedEntities(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]);
  };

  const handleUpload = async (key: EntityKey, file: File) => {
    setBusy(key);
    setResult(null);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: null });
      if (!rows.length) throw new Error('Ficheiro vazio');

      const tpl = TEMPLATES[key];
      let created = 0, failed = 0;
      const errors: string[] = [];

      const userResp = await supabase.auth.getUser();
      const adminId = userResp.data.user?.id;

      for (const row of rows) {
        const missing = tpl.required.filter((f) => !row[f]);
        if (missing.length) { failed++; errors.push(`${row.name || 'linha'}: faltam ${missing.join(', ')}`); continue; }

        let payload: any = { ...row };

        if (key === 'pharmacies' || key === 'clinics' || key === 'hospitals') {
          const entityType = key === 'pharmacies' ? 'pharmacy' : key === 'hospitals' ? 'hospital' : 'clinic';
          const rawImage = row.image_url ?? row.logo_url ?? row.photo_url ?? null;
          const normalizedImage = normalizeImageUrl(rawImage);
          payload = {
            source: 'user_submit',
            country_id: country?.id || 'MZ', // Garantir country_id
            entity_type: entityType,
            name: row.name,
            address: row.address ?? null,
            city: row.city,
            neighborhood: row.neighborhood ?? null,
            phone: row.phone ?? null,
            website: row.website ?? null,
            description: row.description ?? (key === 'hospitals' ? 'Hospital' : key === 'clinics' ? 'Clínica' : null),
            image_url: normalizedImage,
            latitude: row.latitude ?? row.lat ?? null,
            longitude: row.longitude ?? row.lng ?? null,
            raw_payload: { imported_via_excel: true, original_row: row },
            search_meta: { imported_via: 'excel', imported_at: new Date().toISOString() },
            proposed_by: adminId ?? null,
            status: 'pending',
          };
        } else if (key === 'doctors') {
          if (typeof payload.languages === 'string') {
            payload.languages = payload.languages.split(',').map((s: string) => s.trim()).filter(Boolean);
          }
          payload.country_id = country?.id || 'MZ';
        }

        const { error } = key === 'pharmacies' || key === 'clinics' || key === 'hospitals'
          ? await supabase.from('place_proposals').insert(payload)
          : await (supabase.from(tpl.table as any)).insert(payload);

        if (error) { failed++; errors.push(`${row.name || row.user_id}: ${error.message}`); } else created++;
      }

      setResult({ created, failed, errors: errors.slice(0, 10), total: rows.length });
      toast.success(`${created} proposta(s) enviada(s) para curadoria, ${failed} com erro`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const handleAutoImport = async () => {
    if (!cities.trim()) return toast.error("Indique pelo menos uma cidade");
    if (selectedEntities.length === 0) return toast.error("Selecione pelo menos uma categoria");
    setBusy('auto');
    setResult(null);
    setTally({ proposed: 0, skipped: 0, errors: [] });
    const cityList = cities.split(',').map((s) => s.trim()).filter(Boolean);
    const total = cityList.length * selectedEntities.length;
    setProgress({ done: 0, total, label: 'A iniciar…' });
    let done = 0;
    const agg = { proposed: 0, skipped: 0, createdStores: 0, createdClinics: 0, errors: [] as string[] };
    try {
      // Paginamos por (cidade × categoria) para dar feedback ao vivo e evitar timeout.
      for (const city of cityList) {
        for (const entity of selectedEntities) {
          setProgress({ done, total, label: `${city} · ${entity}` });
          try {
            const { data, error } = await supabase.functions.invoke('import-places', {
              body: { cities: [city], country_id: country?.id, entities: [entity], mode: 'draft' },
            });
            if (error) throw error;
            agg.proposed += data?.proposed ?? 0;
            agg.skipped += data?.skipped ?? 0;
            agg.createdStores += data?.createdStores ?? 0;
            agg.createdClinics += data?.createdClinics ?? 0;
            if (Array.isArray(data?.errors)) agg.errors.push(...data.errors);
            setTally({ proposed: agg.proposed, skipped: agg.skipped, errors: agg.errors.slice(-10) });
          } catch (chunkErr: any) {
            agg.errors.push(`${city}/${entity}: ${chunkErr.message || 'erro'}`);
            setTally({ proposed: agg.proposed, skipped: agg.skipped, errors: agg.errors.slice(-10) });
          }
          done++;
          setProgress({ done, total, label: `${city} · ${entity}` });
        }
      }
      setResult(agg);
      toast.success(`Importação concluída: ${agg.proposed} novas, ${agg.skipped} duplicadas.`);
    } catch (e: any) {
      toast.error(e.message || 'Erro na importação');
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-5xl">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-2">
            <Globe className="text-primary h-8 w-8" /> Importador Regional
          </h1>
          <p className="text-muted-foreground">Escalando o ecossistema MedWallet em {country?.name}.</p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-1 border-primary text-primary font-bold">
          {country?.id}
        </Badge>
      </div>

      <Card>
        <CardHeader><CardTitle>Instituições do Reino Unido</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">Consulte o catálogo oficial e pesquise informações atuais Google por localidade. Os dados Google não são copiados para a curadoria.</p>
          <Button asChild variant="outline"><Link to="/uk/institutions">Abrir diretório britânico <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
        </CardContent>
      </Card>

      <Card className="border-primary/30 bg-primary/5 shadow-premium">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Auto-importar via Google Maps (API)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Esta ferramenta utiliza a Google Places API para encontrar estabelecimentos de saúde reais em <strong>{country?.name}</strong>.
            Tudo o que for encontrado será enviado para a tua fila de curadoria em <Link to="/admin/curation" className="text-primary underline font-bold">/admin/curation</Link>.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {ALL_ENTITIES.map(ent => {
              const active = selectedEntities.includes(ent.id);
              const Icon = ent.icon;
              return (
                <button
                  key={ent.id}
                  type="button"
                  onClick={() => toggleEntity(ent.id)}
                  className={`flex items-center gap-2 rounded-xl border-2 p-3 text-left transition-all ${
                    active
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-primary/40'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${ent.color}`} />
                  <span className="text-xs font-bold flex-1">{ent.label}</span>
                  {active && <Check className="h-3.5 w-3.5 text-primary" />}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Label>Cidades em {country?.name} (separadas por vírgula)</Label>
              <Input value={cities} onChange={(e) => setCities(e.target.value)} placeholder="Ex: Maputo, Matola..." />
              {country?.config?.cities && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {country.config.cities.slice(0, 10).map((c: string) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        const list = cities.split(',').map(s => s.trim()).filter(Boolean);
                        if (!list.includes(c)) setCities([...list, c].join(', '));
                      }}
                      className="text-[10px] px-2 py-1 rounded-full bg-white border hover:bg-primary/5 hover:border-primary/40 font-semibold"
                    >
                      + {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Button onClick={handleAutoImport} disabled={busy === 'auto'} className="font-bold">
              <MapPin className="h-4 w-4 mr-2" />
              {busy === 'auto' ? 'A contactar Google API...' : 'Importar Estabelecimentos'}
            </Button>
          </div>

          {progress && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground font-semibold">
                <span>A processar: {progress.label}</span>
                <span>{progress.done}/{progress.total}</span>
              </div>
              <Progress value={progress.total > 0 ? (progress.done / progress.total) * 100 : 0} />
              <div className="text-xs text-muted-foreground">
                Novas: <strong className="text-primary">{tally.proposed}</strong> ·
                Duplicadas: <strong>{tally.skipped}</strong>
                {tally.errors.length > 0 && <> · Erros: <strong className="text-destructive">{tally.errors.length}</strong></>}
              </div>
            </div>
          )}

          {result && (
            <Alert className="bg-secondary/10 border-secondary/30 mt-2">
              <History className="h-4 w-4 text-secondary" />
              <AlertTitle className="text-sm">Importação concluída</AlertTitle>
              <AlertDescription className="text-xs">
                <strong>{result.proposed ?? 0}</strong> proposta(s) novas em rascunhos ·{' '}
                <strong>{result.skipped ?? 0}</strong> já existente(s) (deduplicado).
                <Link to="/admin/curation" className="inline-flex items-center gap-1 ml-2 text-primary font-semibold underline">
                  Ir para a curadoria <ArrowRight className="h-3 w-3" />
                </Link>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" /> Importar via Excel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4">
            <Info className="h-4 w-4" />
            <AlertTitle>Formato</AlertTitle>
            <AlertDescription className="text-sm">
              Faça download do template, preencha as linhas e carregue o ficheiro <code>.xlsx</code>.
              Para imagens, use um link público (PNG/JPG) — recomendado fazer upload no Supabase Storage primeiro.
              Coordenadas em formato decimal (ex.: <code>-25.9692</code>, <code>32.5732</code>).
            </AlertDescription>
          </Alert>

          <Tabs defaultValue="pharmacies">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="pharmacies">Farmácias</TabsTrigger>
              <TabsTrigger value="clinics">Clínicas</TabsTrigger>
              <TabsTrigger value="hospitals">Hospitais</TabsTrigger>
              <TabsTrigger value="doctors">Médicos</TabsTrigger>
            </TabsList>

            {(Object.keys(TEMPLATES) as EntityKey[]).map((key) => {
              const tpl = TEMPLATES[key];
              return (
                <TabsContent key={key} value={key} className="space-y-4 pt-4">
                  <div className="text-sm space-y-2">
                    <p className="text-muted-foreground">{tpl.notes}</p>
                    <div className="flex flex-wrap gap-1">
                      <span className="text-xs text-muted-foreground mr-2">Obrigatórios:</span>
                      {tpl.required.map((f) => (
                        <Badge key={f} variant="secondary">{f}</Badge>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <span className="text-xs text-muted-foreground mr-2">Colunas:</span>
                      {Object.keys(tpl.sample).map((f) => (
                        <Badge key={f} variant="outline">{f}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => downloadTemplate(key)}>
                      <Download className="h-4 w-4 mr-2" /> Baixar template
                    </Button>
                    <Label className="cursor-pointer">
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        hidden
                        onChange={(e) => e.target.files?.[0] && handleUpload(key, e.target.files[0])}
                      />
                      <span className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-primary text-primary-foreground text-sm font-medium">
                        <Upload className="h-4 w-4" />
                        {busy === key ? 'A processar...' : 'Carregar Excel'}
                      </span>
                    </Label>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Resultado</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted p-3 rounded overflow-auto max-h-64">
              {JSON.stringify(result, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}