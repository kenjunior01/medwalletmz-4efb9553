import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { SEOHead } from '@/components/seo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Search, MapPin, Phone, ExternalLink, Hospital, Star } from '@/components/icons/lucide-compat';

const CATEGORIES = { hospital: 'Hospitals', clinic: 'GP surgeries & clinics', pharmacy: 'Pharmacies', laboratory: 'Laboratories', veterinary: 'Veterinary care' };
const OFFICIAL_CATEGORIES = { hospital: 'Hospitals', clinic: 'GP practices', pharmacy: 'Pharmacies', dispenser: 'Dispensers', nhs_site: 'NHS care sites' };
const REGIONS = {
  England: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Bristol', 'Liverpool', 'Newcastle'],
  Scotland: ['Edinburgh', 'Glasgow', 'Aberdeen', 'Inverness'],
  Wales: ['Cardiff', 'Swansea', 'Newport', 'Wrexham'],
  'Northern Ireland': ['Belfast', 'Derry', 'Lisburn', 'Newry'],
};
type Category = keyof typeof CATEGORIES;
type Attribution = { provider?: string; providerUri?: string };
type Place = {
  id: string; detailToken?: string; displayName?: { text?: string }; formattedAddress?: string; businessStatus?: string;
  internationalPhoneNumber?: string; nationalPhoneNumber?: string; websiteUri?: string; googleMapsUri?: string;
  rating?: number; userRatingCount?: number;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  currentOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] };
  accessibilityOptions?: { wheelchairAccessibleEntrance?: boolean };
  attributions?: Attribution[];
  reviews?: Array<{ name?: string; rating?: number; text?: { text?: string }; relativePublishTimeDescription?: string;
    authorAttribution?: { displayName?: string; uri?: string } }>;
};
type SearchResult = { places: Place[]; nextPageToken?: string; fetchedAt: string };
type DetailResult = { place: Place; fetchedAt: string };

function externalUrl(value?: string) {
  try { const u = new URL(value || ''); return ['https:', 'http:'].includes(u.protocol) ? u.href : undefined; } catch { return undefined; }
}
async function lookup<T>(body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke('uk-institutions', { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      let failure;
      try { failure = await error.context.json(); } catch { /* Fall back to the transport message. */ }
      throw new Error(failure?.error || 'The institution service is unavailable. Please try again.');
    }
    throw new Error(error.message);
  }
  return data as T;
}
function Source({ attributions = [] }: { attributions?: Attribution[] }) {
  return <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
    <span translate="no" className="whitespace-nowrap font-sans text-xs font-normal not-italic tracking-normal">Google Maps</span>
    {attributions.map((a, i) => externalUrl(a.providerUri)
      ? <a key={i} href={externalUrl(a.providerUri)} target="_blank" rel="noopener noreferrer" className="underline">{a.provider}</a>
      : <span key={i}>{a.provider}</span>)}
  </div>;
}

export default function UkInstitutions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [officialLocality, setOfficialLocality] = useState(params.get('officialLocality') || '');
  const [officialType, setOfficialType] = useState(params.get('officialType') || 'all');
  const [importProgress, setImportProgress] = useState('');
  const officialPage = Math.max(0, Number(params.get('officialPage')) || 0);
  const official = useQuery({
    queryKey: ['uk-official-directory', params.get('officialLocality'), params.get('officialType'), officialPage],
    queryFn: async () => {
      let query = supabase.from('uk_official_institutions').select('*', { count: 'exact' });
      const type = params.get('officialType');
      if (type && type in OFFICIAL_CATEGORIES) query = query.eq('category', type);
      const term = (params.get('officialLocality') || '').replace(/[^\p{L}\p{N}\s.'’-]/gu, '').trim().slice(0, 100);
      if (term) query = query.or(`name.ilike.%${term}%,city.ilike.%${term}%,address.ilike.%${term}%,postcode.ilike.%${term}%`);
      const { data, error, count } = await query.order('name').order('id').range(officialPage * 24, officialPage * 24 + 23);
      if (error) throw error;
      return { rows: data, count: count ?? 0 };
    },
  });
  const administrator = useQuery({
    queryKey: ['uk-directory-admin', user?.id], enabled: !!user,
    queryFn: async () => { const { data, error } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' }); return !error && data === true; },
  });
  const refreshOfficial = useMutation({
    mutationFn: async () => {
      let imported = 0;
      for (const dataset of ['gp', 'ni_gp', 'nhs_sites', 'pharmacy', 'scot_gp', 'scot_hospitals', 'scot_dispensers']) {
        let offset = 0;
        for (let batch = 0; batch < 25; batch++) {
          setImportProgress(`${dataset} · ${imported.toLocaleString('en-GB')} records processed`);
          const { data, error } = await supabase.functions.invoke('uk-official-import', { body: { dataset, offset, limit: 5000 } });
          if (error) throw new Error(`Import stopped at ${dataset}, offset ${offset}. Existing records were preserved. Retry to resume safely.`);
          imported += data.imported;
          if (data.nextOffset === null) break;
          if (data.nextOffset <= offset || batch === 24) throw new Error('Unexpected import continuation. Import stopped safely.');
          offset = data.nextOffset;
        }
      }
      return imported;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['uk-official-directory'] }),
  });
  const [locality, setLocality] = useState(params.get('locality') || '');
  const [category, setCategory] = useState<Category>((params.get('category') in CATEGORIES ? params.get('category') : 'hospital') as Category);
  const [searchStarted, setSearchStarted] = useState(false);
  const [detailStarted, setDetailStarted] = useState(false);
  const selectedId = params.get('place');
  const search = useQuery({
    queryKey: ['uk-institutions', user?.id, params.get('locality'), params.get('category'), params.get('pageToken')],
    queryFn: () => lookup<SearchResult>({ action: 'search', locality: params.get('locality'), category: params.get('category'),
      ...(params.get('pageToken') ? { pageToken: params.get('pageToken') } : {}) }),
    enabled: !!user && searchStarted, retry: false, gcTime: 0, staleTime: Infinity,
    refetchOnWindowFocus: false, refetchOnReconnect: false, refetchOnMount: false,
  });
  const details = useQuery({
    queryKey: ['uk-institution', user?.id, selectedId],
    queryFn: () => lookup<DetailResult>({ action: 'details', placeId: selectedId,
      detailToken: search.data?.places.find(p => p.id === selectedId)?.detailToken }),
    enabled: !!user && !!selectedId && detailStarted && !!search.data?.places.some(p => p.id === selectedId && p.detailToken), retry: false, gcTime: 0, staleTime: Infinity,
    refetchOnWindowFocus: false, refetchOnReconnect: false, refetchOnMount: false,
  });
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!user || locality.trim().length < 2) return;
    const same = searchStarted && params.get('locality') === locality.trim() && params.get('category') === category && !params.get('pageToken');
    setDetailStarted(false);
    setParams(prev => { const next = new URLSearchParams(prev); next.set('locality', locality.trim()); next.set('category', category); next.delete('pageToken'); next.delete('place'); return next; });
    setSearchStarted(true);
    if (same) void search.refetch();
  }
  const place = details.data?.place;
  const hours = place?.currentOpeningHours?.weekdayDescriptions ?? place?.regularOpeningHours?.weekdayDescriptions;
  const phone = place?.internationalPhoneNumber || place?.nationalPhoneNumber;

  return <main lang="en-GB" className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-6">
    <SEOHead title="UK hospitals, clinics & pharmacies — MedWallet" description="Find healthcare institutions across England, Scotland, Wales and Northern Ireland. Search current Google Maps listings by town or postcode." path="/uk/institutions" />
    <Link to="/app" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Your health dashboard</Link>
    <header className="rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-accent/20 p-6 md:p-8">
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-primary">United Kingdom · Local healthcare</p>
      <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Find care, simply.</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">Hospitals, GP surgeries, clinics and pharmacies — across all four UK nations. Search by town, area or postcode and check current information.</p>
    </header>
    <section aria-label="Official institution catalogue" className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">Official healthcare directory</h2><p className="mt-1 text-sm text-muted-foreground">Public NHS and Public Health Scotland records. No sign-in needed.</p></div>
        {administrator.data && <Button variant="outline" disabled={refreshOfficial.isPending} onClick={() => refreshOfficial.mutate()}>{refreshOfficial.isPending ? 'Importing official records…' : 'Refresh official catalogue'}</Button>}
      </div>
      {refreshOfficial.isPending && <p role="status" className="text-sm">{importProgress}</p>}
      {refreshOfficial.isError && <p role="alert" className="text-sm text-destructive">{refreshOfficial.error.message}</p>}
      {refreshOfficial.isSuccess && <p role="status" className="text-sm">{refreshOfficial.data.toLocaleString('en-GB')} official records processed. Existing codes were updated, not duplicated.</p>}
      <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={event => { event.preventDefault(); setParams(prev => { const next = new URLSearchParams(prev); next.set('officialLocality', officialLocality.trim()); next.set('officialType', officialType); next.delete('officialPage'); return next; }); }}>
        <div className="space-y-2"><Label htmlFor="official-locality">Official name, town or postcode</Label><Input id="official-locality" value={officialLocality} onChange={e => setOfficialLocality(e.target.value)} maxLength={100} placeholder="e.g. Glasgow, SW1A or hospital name" /></div>
        <div className="space-y-2"><Label htmlFor="official-type">Official record type</Label><select id="official-type" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={officialType} onChange={e => setOfficialType(e.target.value)}><option value="all">All official records</option>{Object.entries(OFFICIAL_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
        <Button type="submit" className="sm:self-end" disabled={official.isFetching}>Search official catalogue</Button>
      </form>
      <p className="rounded-xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">Coverage: GP practices in England, Wales, Scotland and Northern Ireland; NHS sites in England and Wales; NHS hospitals in Scotland; pharmacies in England and dispensers in Scotland. NHS sites include many services, not just hospitals. Codes may describe different services at the same address. This is not a complete register of every private clinic, hospital or pharmacy in the UK.</p>
      {official.isFetching && <p role="status" className="text-sm">Loading official institutions…</p>}
      {official.isError && <p role="alert" className="text-sm text-destructive">The official catalogue could not load. <button onClick={() => official.refetch()} className="underline">Try loading the catalogue again</button></p>}
      {official.data && <><p className="text-sm font-semibold">{official.data.count.toLocaleString('en-GB')} official records · page {officialPage + 1}</p>
        {!official.data.rows.length && <p className="text-sm text-muted-foreground">No official records match this filter. Try the Google search below for other institutions.</p>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{official.data.rows.map(record => <article key={record.id} className="rounded-xl border p-4">
          <p className="mb-2 text-xs font-semibold text-primary">{OFFICIAL_CATEGORIES[record.category]} · {record.coverage}</p><h3 className="font-bold">{record.name}</h3><p className="mt-2 text-sm text-muted-foreground">{record.address} · {record.postcode}</p>
          {record.phone && <a href={`tel:${record.phone.replace(/[^\d+]/g, '')}`} className="mt-2 inline-flex items-center gap-2 text-sm text-primary"><Phone className="h-4 w-4" />{record.phone}</a>}
          <details className="mt-3 text-xs"><summary className="cursor-pointer font-semibold">Source & published hours</summary><p className="mt-2">Official code: {record.source_code}</p><p>Edition: {record.source_edition}</p><p>Imported: {new Date(record.imported_at).toLocaleDateString('en-GB')}</p>
            {record.opening_hours && Object.entries(record.opening_hours).map(([day, hours]) => <p key={day}>{day}: {String(hours || 'Unavailable')}</p>)}
            {!record.opening_hours && <p>Opening hours not supplied in this official dataset.</p>}
            <a href={externalUrl(record.source_url)} target="_blank" rel="noopener noreferrer" className="underline">Official source file</a>
          </details>
          <Button className="mt-3 w-full" size="sm" variant="outline" onClick={() => { setLocality(`${record.name} ${record.postcode || ''}`.slice(0, 100)); setCategory(record.category === 'hospital' || /hospital/i.test(record.name) ? 'hospital' : ['pharmacy','dispenser'].includes(record.category) ? 'pharmacy' : 'clinic'); }}>Prepare Google search</Button>
        </article>)}</div>
        <div className="flex gap-2"><Button variant="outline" disabled={officialPage === 0 || official.isFetching} onClick={() => setParams(prev => { const next = new URLSearchParams(prev); next.set('officialPage', String(officialPage - 1)); return next; })}>Previous official records</Button><Button variant="outline" disabled={(officialPage + 1) * 24 >= official.data.count || official.isFetching} onClick={() => setParams(prev => { const next = new URLSearchParams(prev); next.set('officialPage', String(officialPage + 1)); return next; })}>Next official records</Button></div>
      </>}
      <p className="text-xs text-muted-foreground">Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noopener noreferrer" className="underline">Open Government Licence v3.0</a>. Sources: NHS England ODS, NHSBSA and Public Health Scotland. Confirm current services directly; records do not imply MedWallet partnership or verified clinical services.</p>
    </section>
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="mb-3 text-xl font-bold">Current Google information</h2>
      <p className="mb-4 text-sm text-muted-foreground">Look up contacts, hours, reviews and directions. Match the name and address yourself; similar names may refer to different institutions.</p>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div className="space-y-2"><Label htmlFor="uk-locality">Town, area or postcode</Label><Input id="uk-locality" value={locality} onChange={e => setLocality(e.target.value)} placeholder="e.g. London, Belfast or SW1A" minLength={2} maxLength={100} required /></div>
        <div className="space-y-2"><Label htmlFor="uk-category">Institution type</Label><select id="uk-category" value={category} onChange={e => setCategory(e.target.value as Category)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          {Object.entries(CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></div>
        <Button type="submit" disabled={!user || search.isFetching}><Search className="mr-2 h-4 w-4" />{search.isFetching ? 'Searching…' : 'Search institutions'}</Button>
      </form>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(REGIONS).map(([region, cities]) => <div key={region}><h2 className="mb-2 text-xs font-bold">{region}</h2><div className="flex flex-wrap gap-1">
          {cities.map(city => <button type="button" key={city} onClick={() => setLocality(city)} className="rounded-full border px-2 py-1 text-xs text-muted-foreground hover:border-primary hover:text-primary">{city}</button>)}
        </div></div>)}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Searches happen only when you press Search. Your search locality and category are sent to Google, not medical records or symptoms. Results are not a complete national register, and listings are not verified MedWallet partners.</p>
      {!user && <div className="mt-4 rounded-xl bg-primary/5 p-4"><p className="text-sm">Sign in to search current institution information.</p><Link to="/auth?next=%2Fuk%2Finstitutions" className="mt-2 inline-flex font-semibold text-primary underline">Sign in to search</Link></div>}
    </section>
    {search.isError && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{search.error.message} <Button variant="outline" size="sm" onClick={() => search.refetch()} disabled={search.isFetching}>Try again</Button></div>}
    {search.isFetching && <p role="status" className="text-sm text-muted-foreground">Searching Google Maps for institutions…</p>}
    {search.data && <section aria-label="Institution search results" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">{search.data.places.length} results in {params.get('locality')}</h2><p className="text-xs text-muted-foreground">Fetched {new Date(search.data.fetchedAt).toLocaleString('en-GB')}</p></div>
      {!search.data.places.length && <p className="rounded-xl border p-5 text-muted-foreground">No UK institutions found for this search. Try another locality or category.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{search.data.places.map(p => <article key={p.id} className={`rounded-2xl border bg-card p-5 ${selectedId === p.id ? 'border-primary' : ''}`}>
        <Hospital className="mb-3 h-5 w-5 text-primary" /><h3 className="font-bold">{p.displayName?.text || 'Institution'}</h3>
        <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{p.formattedAddress || 'Address unavailable'}</p>
        {p.businessStatus && p.businessStatus !== 'OPERATIONAL' && <p className="mt-2 text-sm font-semibold text-destructive">{p.businessStatus === 'CLOSED_PERMANENTLY' ? 'Permanently closed' : 'Temporarily closed'}</p>}
        <Button className="mt-4 w-full" variant="outline" disabled={details.isFetching} onClick={() => { setParams(prev => { const next = new URLSearchParams(prev); next.set('place', p.id); return next; }); setDetailStarted(true); }}>View details</Button>
        <Source attributions={p.attributions} />
      </article>)}</div>
      {search.data.nextPageToken && <Button variant="outline" disabled={search.isFetching} onClick={() => { setDetailStarted(false); setParams(prev => { const next = new URLSearchParams(prev); next.set('pageToken', search.data.nextPageToken!); next.delete('place'); return next; }); }}>Next results</Button>}
    </section>}
    {details.isFetching && <p role="status">Loading institution details…</p>}
    {details.isError && <div role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm">{details.error.message}<Button variant="outline" onClick={() => details.refetch()}>Retry details</Button></div>}
    {place && <section aria-label="Institution details" className="rounded-2xl border border-primary/30 bg-card p-6">
      <h2 className="text-2xl font-bold">{place.displayName?.text}</h2><p className="mt-2 text-muted-foreground">{place.formattedAddress}</p>
      {place.businessStatus && place.businessStatus !== 'OPERATIONAL' && <p className="mt-3 font-semibold text-destructive">{place.businessStatus === 'CLOSED_PERMANENTLY' ? 'Permanently closed' : 'Temporarily closed'}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {phone && <a className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold" href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Phone className="h-4 w-4" />{phone}</a>}
        {externalUrl(place.websiteUri) && <a href={externalUrl(place.websiteUri)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold">Website <ExternalLink className="h-4 w-4" /></a>}
        {externalUrl(place.googleMapsUri) && <a href={externalUrl(place.googleMapsUri)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold">Directions & photos on Google Maps <ExternalLink className="h-4 w-4" /></a>}
      </div>
      {!phone && <p className="mt-3 text-sm text-muted-foreground">Phone number not provided by Google.</p>}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div><h3 className="font-bold">Opening hours</h3>
          {typeof place.currentOpeningHours?.openNow === 'boolean' && <p className="mt-2 text-sm font-semibold">{place.currentOpeningHours.openNow ? 'Open now' : 'Closed now'} · according to Google</p>}
          {hours?.length ? <ul className="mt-2 space-y-1 text-sm text-muted-foreground">{hours.map(day => <li key={day}>{day}</li>)}</ul> : <p className="mt-2 text-sm text-muted-foreground">Hours unavailable. Contact the institution before travelling.</p>}
          {typeof place.accessibilityOptions?.wheelchairAccessibleEntrance === 'boolean' && <p className="mt-3 text-sm">Wheelchair-accessible entrance: {place.accessibilityOptions.wheelchairAccessibleEntrance ? 'reported available' : 'reported unavailable'}</p>}
        </div>
        <div><h3 className="font-bold">Google reviews</h3>{typeof place.rating === 'number' ? <p className="mt-2 flex items-center gap-2"><Star className="h-4 w-4 text-primary" />{place.rating}/5 · {place.userRatingCount ?? 0} ratings</p> : <p className="mt-2 text-sm text-muted-foreground">Rating unavailable.</p>}
          <p className="mt-2 text-xs text-muted-foreground">Google provides a selection of up to five reviews, not the complete review history.</p>
          {place.reviews?.map((review, index) => <blockquote key={review.name || index} className="mt-3 border-l-2 pl-3 text-sm">
            <p className="text-muted-foreground">{review.text?.text}</p><footer className="mt-1 text-xs">{externalUrl(review.authorAttribution?.uri) ? <a href={externalUrl(review.authorAttribution?.uri)} target="_blank" rel="noopener noreferrer" className="underline">{review.authorAttribution?.displayName || 'Google reviewer'}</a> : review.authorAttribution?.displayName || 'Google reviewer'} · {review.rating}/5 · {review.relativePublishTimeDescription}</footer>
          </blockquote>)}
        </div>
      </div>
      <p className="mt-5 text-xs text-muted-foreground">Information retrieved {new Date(details.data.fetchedAt).toLocaleString('en-GB')}. Confirm services and opening hours directly. A Google listing does not mean this institution accepts bookings through MedWallet.</p>
      <Source attributions={place.attributions} />
    </section>}
    <footer className="rounded-xl bg-muted/50 p-4 text-xs leading-relaxed text-muted-foreground">For immediate danger call <a href="tel:999" className="font-bold underline">999</a> or <a href="tel:112" className="font-bold underline">112</a>. For urgent non-emergency advice, contact NHS 111. Google searches may incur usage charges. <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline">Google Privacy Policy</a> · <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener noreferrer" className="underline">Google Maps Terms</a></footer>
  </main>;
}
