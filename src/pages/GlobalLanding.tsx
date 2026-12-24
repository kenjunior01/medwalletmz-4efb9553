import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, FileText, Globe2, Heart, Pill, Users, ChevronDown, X } from '@/components/icons/lucide-compat';
import { useCountry } from '@/contexts/CountryContext';
import { SEOHead } from '@/components/seo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    icon: FileText,
    title: 'Registos de saúde',
    description: 'Organize receitas, resultados de exames e documentos num só lugar privado.',
  },
  {
    icon: Pill,
    title: 'Lembretes de medicação',
    description: 'Use lembretes para ajudar a gerir rotinas diárias de medicação.',
  },
  {
    icon: Users,
    title: 'Cuidado familiar coordenado',
    description: 'Mantenha os detalhes de saúde da família organizados e coordene cuidados quando necessário.',
  },
];

interface Region {
  id: string;
  label: string;
  emoji: string;
  countries: string[];
}

const REGIONS: Region[] = [
  { id: 'africa_south', label: 'África Austral', emoji: '🌍', countries: ['MZ', 'AO', 'ZA'] },
  { id: 'africa_east', label: 'África Oriental', emoji: '🌿', countries: ['KE', 'TZ', 'UG', 'ET', 'RW'] },
  { id: 'africa_west', label: 'África Ocidental', emoji: '🏖️', countries: ['NG', 'GH', 'SN', 'CI', 'CV', 'GW'] },
  { id: 'africa_north', label: 'África do Norte', emoji: '🏜️', countries: ['MA', 'EG'] },
  { id: 'africa_central', label: 'África Central', emoji: '🌳', countries: ['CM', 'CD', 'ST'] },
  { id: 'latam', label: 'América Latina', emoji: '🌎', countries: ['BR'] },
  { id: 'europe', label: 'Europa', emoji: '🏰', countries: ['GB', 'PT'] },
  { id: 'asia', label: 'Ásia', emoji: '🌏', countries: ['IN'] },
];

export default function GlobalLanding() {
  const navigate = useNavigate();
  const { country, allCountries, loading, setCountryById, detectedCountrySuggestion, t } = useCountry();
  const [regionModalOpen, setRegionModalOpen] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  const selectMarket = (countryId: string) => {
    setCountryById(countryId);
    const region = REGIONS.find(r => r.countries.includes(countryId));
    if (region) setSelectedRegion(region.id);
    setRegionModalOpen(false);
  };

  const handleDetectedSuggestion = () => {
    if (detectedCountrySuggestion) {
      selectMarket(detectedCountrySuggestion.id);
    }
  };

  const getCountriesForRegion = (regionId: string) => {
    const region = REGIONS.find(r => r.id === regionId);
    if (!region) return [];
    return allCountries.filter(c => region.countries.includes(c.id));
  };

  const getAllAvailableCountries = () => {
    return allCountries.filter(c => c.id !== 'GLOBAL');
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead
        title="MedWallet — Saúde organizada em um só lugar"
        description="Mantenha registos de saúde, lembretes de medicação e informações importantes da família organizados em um só lugar."
        path="/"
      />

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Link to="/" className="text-xl font-black tracking-tight text-foreground">MedWallet</Link>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="h-10 gap-2 rounded-full border border-border bg-card px-4 text-sm text-foreground hover:bg-secondary"
            onClick={() => setRegionModalOpen(true)}
            disabled={loading || allCountries.length === 0}
            aria-label={t('landing.select_region') || 'Selecionar região'}
          >
            <Globe2 className="h-4 w-4" />
            <span className="hidden sm:inline">
              {country?.name || (t('landing.choose_region') || 'Escolher região')}
            </span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </Button>
          <Link to="/auth" className="hidden rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground sm:inline-flex shadow-sm">
            {t('common.sign_in') || 'Entrar'}
          </Link>
        </div>
      </header>

      <main>
        <section className="px-5 pb-20 pt-16 text-center md:pb-28 md:pt-24">
          <div className="mx-auto max-w-4xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-bold text-primary uppercase tracking-tighter">
              <Globe2 className="h-4 w-4" />
              {t('landing.global_platform') || 'Plataforma global, adaptada localmente'}
            </p>
            <h1 className="mt-7 text-4xl font-black leading-tight sm:text-5xl md:text-6xl">
              A tua informação de saúde,{' '}
              <span className="text-primary">
                {t('landing.all_in_one_place') || 'organizada em um só lugar.'}
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              {t('landing.keep_organised') || 'Mantenha registos de saúde, lembretes de medicação e informações de cuidados familiares organizados — onde quer que esteja.'}
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Button
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 font-bold text-primary-foreground shadow-sm transition-all hover:shadow-medical"
                onClick={() => setRegionModalOpen(true)}
              >
                {t('landing.get_started') || 'Começar'} <ArrowRight className="h-4 w-4" />
              </Button>
              <Link
                to="/app"
                className="inline-flex items-center justify-center rounded-xl border border-border bg-transparent px-7 py-3.5 font-bold text-foreground transition-colors hover:bg-secondary hover:text-primary"
              >
                {t('landing.open_platform') || 'Abrir plataforma'}
              </Link>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              {t('landing.features_vary') || 'Funcionalidades, métodos de pagamento e disponibilidade variam por região. Selecione o teu país para ver o que está disponível.'}
            </p>
          </div>
        </section>

        <section className="px-5 py-16">
          <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <article key={title} className="med-card p-6">
                <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold">{t(`landing.features.${title.toLowerCase().replace(/\s+/g, '_')}`) || title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(`landing.features.${title.toLowerCase().replace(/\s+/g, '_')}_desc`) || description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-secondary/30 px-5 py-16 text-center">
          <div className="mx-auto max-w-3xl">
            <Heart className="mx-auto h-8 w-8 text-primary" />
            <h2 className="mt-4 text-3xl font-black">{t('landing.building_for_all') || 'A construir para famílias e cuidadores em todo o mundo.'}</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              {t('landing.tailored_experience') || 'Estamos a construir para múltiplas regiões, adaptando a experiência às necessidades locais — pagamentos, idiomas, números de emergência e serviços de saúde.'}
            </p>
            <Button variant="outline" className="mt-7 inline-flex rounded-xl border-border bg-transparent px-6 py-3 font-bold text-foreground transition-colors hover:bg-secondary hover:text-primary" onClick={() => setRegionModalOpen(true)}>
              {t('landing.explore_regions') || 'Explorar regiões suportadas'}
            </Button>
          </div>
        </section>

        <section className="px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-black">{t('landing.supported_countries') || 'Países suportados'}</h2>
              <p className="mt-2 text-muted-foreground">{t('landing.more_coming') || 'Mais regiões adicionadas regularmente. Contacte-nos para solicitar o teu país.'}</p>
            </div>
            <div className="space-y-6">
              {REGIONS.map(region => {
                const countries = getCountriesForRegion(region.id);
                if (countries.length === 0) return null;
                return (
                  <div key={region.id} className="med-card p-6">
                    <h3 className="flex items-center gap-2 text-lg font-bold mb-4">
                      <span className="text-2xl">{region.emoji}</span>
                      {region.label}
                      <span className="ml-auto text-sm text-muted-foreground font-normal">{countries.length} {countries.length === 1 ? 'país' : 'países'}</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {countries.map(c => (
                        <Button
                          key={c.id}
                          variant="outline"
                          size="sm"
                          className={cn(
                            'h-9 rounded-full transition-all',
                            'hover:bg-primary hover:text-primary-foreground hover:border-primary'
                          )}
                          onClick={() => selectMarket(c.id)}
                        >
                          {c.flag_url ? (
                            <img src={c.flag_url} alt="" className="h-4 w-4 mr-1.5 rounded" />
                          ) : null}
                          {c.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <span>🏥 {new Date().getFullYear()} MedWallet</span>
          <nav className="flex gap-5">
            <Link to="/legal" className="transition-colors hover:text-primary">{t('common.terms') || 'Termos'}</Link>
            <Link to="/legal/privacy" className="transition-colors hover:text-primary">{t('common.privacy') || 'Privacidade'}</Link>
            <Link to="/contact" className="transition-colors hover:text-primary">{t('common.contact') || 'Contacto'}</Link>
          </nav>
        </div>
        <p className="mx-auto mt-5 max-w-4xl text-center text-xs text-muted-foreground">
          {t('landing.medical_disclaimer') || 'O MedWallet é uma ferramenta organizacional e não substitui profissionais de saúde ou serviços de emergência.'}
        </p>
      </footer>

      {/* Region Selection Modal */}
      {regionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm" onClick={() => setRegionModalOpen(false)}>
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl border border-border bg-card" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-bold">{t('landing.select_your_region') || 'Selecionar região'}</h2>
              <button
                className="h-8 w-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                onClick={() => setRegionModalOpen(false)}
                aria-label={t('common.close') || 'Fechar'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {detectedCountrySuggestion && (
                <div className="mb-4 p-3 rounded-xl bg-primary/10 border border-primary/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Globe2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-bold">{t('landing.detected_region') || 'Detetamos que podes estar em'}</p>
                        <p className="text-sm text-muted-foreground">{detectedCountrySuggestion.name}</p>
                      </div>
                    </div>
                    <Button size="sm" onClick={handleDetectedSuggestion} className="bg-primary text-primary-foreground">
                      {t('landing.use_this_region') || 'Usar esta região'}
                    </Button>
                  </div>
                </div>
              )}

              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3 px-1">
                {t('landing.browse_by_region') || 'Navegar por região'}
              </h3>
              <div className="space-y-3">
                {REGIONS.map(region => {
                  const countries = getCountriesForRegion(region.id);
                  if (countries.length === 0) return null;
                  return (
                    <div key={region.id} className="med-card p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="flex items-center gap-2 font-medium">
                          <span className="text-lg">{region.emoji}</span>
                          {region.label}
                        </span>
                        <span className="text-xs text-muted-foreground">{countries.length} países</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {countries.map(cntry => (
                          <Button
                            key={cntry.id}
                            variant="ghost"
                            size="sm"
                            className="h-8 px-3 text-xs rounded-full hover:bg-primary hover:text-primary-foreground"
                            onClick={() => selectMarket(cntry.id)}
                          >
                            {cntry.name}
                          </Button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-4 border-t border-border">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3 px-1">
                  {t('landing.all_countries') || 'Todos os países'}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {getAllAvailableCountries().map(cntry => (
                    <Button
                      key={cntry.id}
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-xs rounded-full hover:bg-primary hover:text-primary-foreground"
                      onClick={() => selectMarket(cntry.id)}
                    >
                      {cntry.flag_url ? (
                        <img src={cntry.flag_url} alt="" className="h-4 w-4 mr-1.5 rounded" />
                      ) : null}
                      {cntry.name}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
