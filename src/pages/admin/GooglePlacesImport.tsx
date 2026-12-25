import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useCountry } from '@/contexts/CountryContext';
import { useAuth } from '@/contexts/AuthContext';
import { SEOHead } from '@/components/seo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  MapPin, Phone, Globe, RefreshCw, Edit, CheckCircle2, X, ChevronRight, Search,
} from '@/components/icons/lucide-compat';
import { toast } from 'sonner';

type FacilityType = 'pharmacy' | 'clinic' | 'hospital' | 'laboratory' | 'veterinary';

interface FacilityRow {
  id: string;
  name: string;
  type: FacilityType;
  address?: string | null;
  city?: string | null;
  country_id?: string | null;
  phone?: string | null;
  website?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  rating?: number | null;
  is_verified?: boolean | null;
  is_active?: boolean | null;
  description?: string | null;
  image_url?: string | null;
  google_place_id?: string | null;
  source?: string | null;
  created_at?: string | null;
}

const TYPE_LABELS: Record<FacilityType, { label: string; iconClass: string; badgeClass: string }> = {
  hospital: { label: 'Hospital', iconClass: 'bg-destructive/10 text-destructive', badgeClass: 'border-destructive/30 text-destructive' },
  pharmacy: { label: 'Farmácia', iconClass: 'bg-primary/10 text-primary', badgeClass: 'border-primary/30 text-primary' },
  clinic: { label: 'Clínica', iconClass: 'bg-secondary text-secondary-foreground', badgeClass: 'border-border text-foreground' },
  laboratory: { label: 'Laboratório', iconClass: 'bg-secondary text-secondary-foreground', badgeClass: 'border-border text-foreground' },
  veterinary: { label: 'Veterinário', iconClass: 'bg-secondary text-secondary-foreground', badgeClass: 'border-border text-foreground' },
};

export default function GooglePlacesImport() {
  const navigate = useNavigate();
  const { country } = useCountry();
  const { user } = useAuth();

  const [selectedCountryId, setSelectedCountryId] = useState<string>(country?.id || 'MZ');
  const [facilities, setFacilities] = useState<FacilityRow[]>([]);
  const [countriesList, setCountriesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [editFacility, setEditFacility] = useState<FacilityRow | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    address: string;
    city: string;
    phone: string;
    website: string;
    description: string;
    is_active: boolean;
    is_verified: boolean;
  }>({
    name: '',
    address: '',
    city: '',
    phone: '',
    website: '',
    description: '',
    is_active: true,
    is_verified: false,
  });
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadCountries();
  }, []);

  useEffect(() => {
    if (selectedCountryId) loadFacilities();
  }, [selectedCountryId]);

  const loadCountries = async () => {
    try {
      const { data, error } = await supabase
        .from('countries')
        .select('id, name, currency_code, is_active')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      setCountriesList(data || []);
    } catch (err) {
      console.error('Erro ao carregar países:', err);
    }
  };

  const loadFacilities = async () => {
    setLoading(true);
    try {
      const [storesRes, clinicsRes, hospitalsRes, labsRes] = await Promise.all([
        (supabase as any).from('stores').select('*').eq('country_id', selectedCountryId),
        (supabase as any).from('clinics').select('*').eq('country_id', selectedCountryId),
        (supabase as any).from('hospitals').select('*').eq('country_id', selectedCountryId),
        (supabase as any).from('laboratories').select('*').eq('country_id', selectedCountryId),
      ]);

      const all: FacilityRow[] = [];

      (storesRes.data || []).forEach((r: any) => all.push({
        id: r.id, name: r.name, type: 'pharmacy',
        address: r.address, city: r.city, country_id: r.country_id,
        phone: r.phone, website: r.website, latitude: r.latitude, longitude: r.longitude,
        rating: r.rating, is_verified: r.is_verified, is_active: r.is_active,
        description: r.description, image_url: r.image_url,
        google_place_id: r.google_place_id, source: 'google_places',
        created_at: r.created_at,
      }));

      (clinicsRes.data || []).forEach((r: any) => all.push({
        id: r.id, name: r.name, type: (r.type as FacilityType) || 'clinic',
        address: r.address, city: r.city, country_id: r.country_id,
        phone: r.phone, website: r.website, latitude: r.latitude, longitude: r.longitude,
        rating: r.rating, is_verified: r.is_verified, is_active: r.is_active,
        description: r.description, image_url: r.logo_url,
        google_place_id: r.google_place_id, source: 'google_places',
        created_at: r.created_at,
      }));

      (hospitalsRes.data || []).forEach((r: any) => all.push({
        id: r.id, name: r.name, type: 'hospital',
        address: r.address, city: r.city, country_id: r.country_id,
        phone: r.phone, website: r.website, latitude: r.latitude, longitude: r.longitude,
        rating: r.rating, is_verified: r.is_verified, is_active: r.is_active,
        description: r.description, image_url: r.logo_url,
        google_place_id: r.google_place_id, source: 'google_places',
        created_at: r.created_at,
      }));

      (labsRes.data || []).forEach((r: any) => all.push({
        id: r.id, name: r.name, type: 'laboratory',
        address: r.address, city: r.city, country_id: r.country_id,
        phone: r.phone, website: r.website, latitude: r.latitude, longitude: r.longitude,
        rating: r.rating, is_verified: r.is_verified, is_active: r.is_active,
        description: r.description, image_url: r.logo_url,
        google_place_id: r.google_place_id, source: 'google_places',
        created_at: r.created_at,
      }));

      setFacilities(all);
    } catch (err) {
      console.error('Erro ao carregar instituições:', err);
      toast.error('Erro ao carregar instituições');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    setImporting(true);
    setImportResult(null);
    try {
      const res = await supabase.functions.invoke('import-google-complete', {
        body: {
          country_id: selectedCountryId,
          cities: [],
          entities: ['hospital', 'pharmacy', 'clinic', 'laboratory', 'veterinary'],
          radiusMeters: 5000,
          limitPerType: 30,
          mode: 'draft',
        },
      });
      if (res.error) throw res.error;
      setImportResult(res.data);
      toast.success(`Importação concluída: ${res.data.proposed} propostas, ${res.data.createdStores} lojas, ${res.data.createdClinics} clínicas`);
      loadFacilities();
    } catch (err: any) {
      toast.error(err.message || 'Erro na importação');
    } finally {
      setImporting(false);
    }
  };

  const openEdit = (f: FacilityRow) => {
    setEditFacility(f);
    setEditForm({
      name: f.name ?? '',
      address: f.address ?? '',
      city: f.city ?? '',
      phone: f.phone ?? '',
      website: f.website ?? '',
      description: f.description ?? '',
      is_active: f.is_active ?? true,
      is_verified: f.is_verified ?? false,
    });
  };

  const closeEdit = () => {
    setEditFacility(null);
    setEditForm({
      name: '', address: '', city: '', phone: '', website: '', description: '', is_active: true, is_verified: false,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFacility) return;
    setSaving(true);
    try {
      const table = editFacility.type === 'pharmacy' ? 'stores' : 'clinics';
      const { error } = await supabase
        .from(table)
        .update({
          name: editForm.name,
          address: editForm.address,
          city: editForm.city,
          phone: editForm.phone,
          website: editForm.website,
          description: editForm.description,
          is_active: editForm.is_active,
          is_verified: editForm.is_verified,
        })
        .eq('id', editFacility.id);
      if (error) throw error;
      toast.success('Instituição atualizada com sucesso');
      closeEdit();
      loadFacilities();
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const filtered = facilities.filter(f =>
    f.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 flex flex-col gap-4 animate-fade-in">
      <SEOHead
        title="Google Places Import — Gerenciar Instituições"
        description="Gerenciar e importar instituições de saúde do Google Places API por região"
        path="/admin/google-places-import"
      />

      <div>
        <h1 className="text-2xl font-black flex items-center gap-2">
          <Globe className="h-6 w-6 text-primary" aria-hidden="true" />
          Importar e Gerenciar Instituições
        </h1>
        <p className="text-sm text-muted-foreground">
          Importe instituições do Google Places API para sua região e edite os dados.
          Somente países ativos na plataforma.
        </p>
      </div>

      <div className="bento-card p-4 flex flex-col gap-4 md:flex-row md:items-center">
        <div className="flex-1 min-w-[200px]">
          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">
            Região / País
          </Label>
          <select
            value={selectedCountryId}
            onChange={(e) => setSelectedCountryId(e.target.value)}
            className="w-full h-11 rounded-xl border border-input bg-background px-4 py-2 text-sm focus:ring-2 focus:ring-primary"
          >
            {countriesList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.currency_code || ''})
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[200px]">
          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 block">
            Importar do Google Places
          </Label>
          <div className="flex gap-2">
            <Button
              onClick={handleImport}
              disabled={importing}
              size="sm"
              variant="outline"
            >
              {importing ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  Importando...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Importar do Google
                  </>
                )}
            </Button>
            <Button
              onClick={() => setImportResult(null)}
              size="sm"
              variant="ghost"
            >
              Limpar resultado
            </Button>
          </div>
        </div>

        {importResult && (
          <div className="flex-1 p-3 rounded-xl border border-green-200 bg-green-50 text-green-800 text-sm">
            <p className="font-bold">Importação concluída</p>
            <p className="text-[10px] mt-1">
              Propostas: {importResult.proposed} | Lojas: {importResult.createdStores} |
              Clínicas: {importResult.createdClinics} | Hospitais: {importResult.createdHospitals} |
              Laboratórios: {importResult.createdLabs} | Ignoradas: {importResult.skipped}
            </p>
            {importResult.errors?.length && (
              <p className="text-[10px] text-red-600 mt-1">
                Erros: {importResult.errors.slice(0, 3).join(', ')}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, cidade ou endereço..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-11 rounded-xl"
          />
        </div>
      </div>

      {loading && (
        <div className="grid gap-3 md:grid-cols-2 h-64">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="bento-card p-12 text-center text-muted-foreground">
          <MapPin className="h-12 w-12 mx-auto mb-4 opacity-40" aria-hidden="true" />
          <h3 className="font-bold mb-2">Nenhuma instituição encontrada</h3>
          <p className="mb-4">
            Importe instituições do Google Places para esta região ou mude o país.
          </p>
          <Button variant="outline" onClick={() => setImportResult(null)} disabled={importing}>
            {importing ? 'Importando...' : 'Importar do Google Places'}
          </Button>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="flex-1 overflow-y-auto max-h-[70vh]">
          <ScrollArea className="h-full w-full">
              <div className="grid gap-3 p-1">
                {filtered.map((f) => {
                  const typeCfg = TYPE_LABELS[f.type];
                  return (
                    <div
                      key={f.id}
                      className="bento-card p-4 flex flex-col md:flex-row md:items-center gap-4 hover:shadow-medium transition-all border-2 border-transparent hover:border-primary/50"
                    >
                      <div className="flex-shrink-0">
                        <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${typeCfg.iconClass}`}>
                          <MapPin className="h-6 w-6" aria-hidden="true" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2">
                          <h3 className="font-bold truncate">{f.name}</h3>
                          <Badge variant="outline" className={`text-xs ${typeCfg.badgeClass}`}>
                            {typeCfg.label}
                          </Badge>
                          {f.source === 'google_places' && (
                            <Badge variant="secondary" className="text-[9px]">
                              Google Places
                            </Badge>
                          )}
                          {f.is_verified && (
                            <Badge variant="outline" className="text-[9px] border-green-200 text-green-600">
                              Verificado
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate mt-0.5">
                          {f.address || f.city || 'Endereço não disponível'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                          {f.city && <span>{f.city}</span>}
                          {f.phone && <span>· {f.phone}</span>}
                          {f.website && <span>· {f.website}</span>}
                          <Badge
                            variant={f.is_active ? 'default' : 'secondary'}
                            className="text-[9px] px-1.5"
                          >
                            {f.is_active ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(ev) => { ev.stopPropagation(); openEdit(f); }}
                          className="h-10 px-3"
                        >
                          <Edit className="h-3.5 w-3.5 mr-1" /> Editar
                        </Button>
                        {f.google_place_id && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              window.open(`https://www.google.com/maps/search/?api=1&query=${f.latitude},${f.longitude}`, '_blank');
                            }}
                            className="h-10 px-3"
                            title="Abrir no Google Maps"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto" />
                      </div>
                    </div>
                  );
                })}
              </div>
          </ScrollArea>
        </div>
      )}

      {editFacility && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-card rounded-2xl p-6 max-w-md w-full shadow-xl">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-lg font-bold">Editar Instituição</h2>
              <Button variant="ghost" size="icon" onClick={closeEdit}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name" className="text-xs font-bold uppercase tracking-wider text-primary/60 mb-1 block">
                  Nome
                </Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="h-10 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-address" className="text-xs font-bold uppercase tracking-wider text-primary/60 mb-1 block">
                  Endereço
                </Label>
                <Input
                  id="edit-address"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="h-10 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-city" className="text-xs font-bold uppercase tracking-wider text-primary/60 mb-1 block">
                  Cidade
                </Label>
                <Input
                  id="edit-city"
                  value={editForm.city}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  className="h-10 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-phone" className="text-xs font-bold uppercase tracking-wider text-primary/60 mb-1 block">
                  Telefone
                </Label>
                <Input
                  id="edit-phone"
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="h-10 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-website" className="text-xs font-bold uppercase tracking-wider text-primary/60 mb-1 block">
                  Website
                </Label>
                <Input
                  id="edit-website"
                  type="url"
                  value={editForm.website}
                  onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                  className="h-10 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-description" className="text-xs font-bold uppercase tracking-wider text-primary/60 mb-1 block">
                  Descrição
                </Label>
                <Input
                  id="edit-description"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="h-10 rounded-xl"
                />
              </div>

              <div className="flex items-center gap-4 pt-2">
                <div className="flex items-center gap-2">
                  <input
                    id="edit-is-active"
                    type="checkbox"
                    checked={editForm.is_active}
                    onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    className="rounded border-input bg-background"
                  />
                  <Label htmlFor="edit-is-active" className="text-xs font-medium">
                    Ativo
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="edit-is-verified"
                    type="checkbox"
                    checked={editForm.is_verified}
                    onChange={(e) => setEditForm({ ...editForm, is_verified: e.target.checked })}
                    className="rounded border-input bg-background"
                  />
                  <Label htmlFor="edit-is-verified" className="text-xs font-medium">
                    Verificado
                  </Label>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeEdit}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-primary hover:bg-primary/90 disabled:opacity-50"
                  disabled={saving}
                >
                  {saving ? 'Salvando...' : 'Salvar Alterações'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
