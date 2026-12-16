import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, FileText, Globe2, Heart, Pill, Users, ChevronDown, Check, X } from '@/components/icons/lucide-compat';
import { useCountry } from '@/contexts/CountryContext';
import { SEOHead } from '@/components/seo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    icon: FileText,
    title: 'Keep health information together',
    description: 'Organise records, prescriptions and test results in one private place.',
  },
  {
    icon: Pill,
    title: 'Stay on top of medicines',
    description: 'Use reminders to help manage everyday medication routines.',
  },
  {
    icon: Users,
    title: 'Support the people you care for',
    description: 'Keep family health details organised and coordinate care when needed.',
  },
];

interface Region {
  id: string;
  label: string;
  emoji: string;
  countries: string[];
}

const REGIONS: Region[] = [
  { id: 'africa_south', label: 'Africa — Southern', emoji: '🌍', countries: ['MZ', 'AO', 'ZA'] },
  { id: 'africa_east', label: 'Africa — Eastern', emoji: '🌿', countries: ['KE', 'TZ', 'UG', 'ET', 'RW'] },
  { id: 'africa_west', label: 'Africa — Western', emoji: '🏖️', countries: ['NG', 'GH', 'SN', 'CI', 'CV', 'GW'] },
  { id: 'africa_north', label: 'Africa — Northern', emoji: '🏜️', countries: ['MA', 'EG'] },
  { id: 'africa_central', label: 'Africa — Central', emoji: '🌳', countries: ['CM', 'CD', 'ST'] },
  { id: 'latam', label: 'Latin America', emoji: '🌎', countries: ['BR'] },
  { id: 'europe', label: 'Europe', emoji: '🏰', countries: ['GB', 'PT'] },
  { id: 'asia', label: 'Asia', emoji: '🌏', countries: ['IN'] },
];

export default function GlobalLanding() {
  const navigate = useNavigate();
  const { country, allCountries, loading, setCountryById, detectedCountrySuggestion, t } = useCountry();
  const [regionModalOpen, setRegionModalOpen] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  const selectMarket = (countryId: string) => {
    setCountryById(countryId);
    // Find the region for this country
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
    <div className="min-h-screen bg-slate-950 text-white">
      <SEOHead
        title="MedWallet — Your health, organised globally"
        description="A global platform for organising health information and care. Available in 30+ countries with local payments, languages, and health services."
        path="/"
      />

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Link to="/" className="text-xl font-bold tracking-tight">MedWallet</Link>
        <div className="flex items-center gap-3">
          {/* Region Selector Button */}
          <Button
            variant="ghost"
            className="h-10 gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 text-sm text-slate-200 hover:bg-slate-800/50"
            onClick={() => setRegionModalOpen(true)}
            disabled={loading || allCountries.length === 0}
            aria-label={t('landing.select_region') || 'Select your region'}
          >
            <Globe2 className="h-4 w-4" />
            <span className="hidden sm:inline">
              {country?.name || (t('landing.choose_region') || 'Choose region')}
            </span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </Button>
          <Link to="/auth" className="hidden rounded-full bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 sm:inline-flex">
            {t('common.sign_in') || 'Sign in'}
          </Link>
        </div>
        </header>

      <main>
        <section className="px-5 pb-20 pt-16 text-center md:pb-28 md:pt-24">
          <div className="mx-auto max-w-4xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/10 px-4 py-2 text-sm font-medium text-teal-200">
              <Globe2 className="h-4 w-4" />
              {t('landing.global_platform') || 'A global platform, shaped for local needs'}
            </p>
            <h1 className="mt-7 text-4xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
              Your health information,{' '}
              <span className="bg-gradient-to-r from-teal-300 to-indigo-300 bg-clip-text text-transparent">
                {t('landing.all_in_one_place') || 'all in one place.'}
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-300 md:text-xl">
              {t('landing.keep_organised') || 'Keep health records, medicine reminders and family care information organised, wherever you are.'}
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Button
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-500 to-indigo-500 px-7 py-3.5 font-semibold text-white shadow-lg shadow-teal-500/25 transition-transform hover:scale-105"
                onClick={() => setRegionModalOpen(true)}
              >
                {t('landing.get_started') || 'Get started'} <ArrowRight className="h-4 w-4" />
              </Button>
              <Link
                to="/app"
                className="inline-flex items-center justify-center rounded-full border border-slate-600 px-7 py-3.5 font-semibold text-slate-200 transition-colors hover:border-teal-400 hover:text-teal-300"
              >
                {t('landing.open_platform') || 'Open the platform'}
              </Link>
            </div>
            <p className="mt-5 text-sm text-slate-400">
              {t('landing.features_vary') || 'Features, payments, and availability vary by region. Select your country to see what\'s available.'}
            </p>
          </div>
        </section>

        <section className="px-5 py-16">
          <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <div className="mb-5 inline-flex rounded-xl bg-teal-400/10 p-3 text-teal-300">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-semibold">{t(`landing.features.${title.toLowerCase().replace(/\s+/g, '_')}`) || title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{t(`landing.features.${title.toLowerCase().replace(/\s+/g, '_')}_desc`) || description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-800 bg-slate-900/50 px-5 py-16 text-center">
          <div className="mx-auto max-w-3xl">
            <Heart className="mx-auto h-8 w-8 text-teal-300" />
            <h2 className="mt-4 text-3xl font-bold">{t('landing.building_for_all') || 'Building for families and carers worldwide.'}</h2>
            <p className="mt-4 leading-relaxed text-slate-300">
              {t('landing.tailored_experience') || 'We are building for multiple regions while tailoring the experience to local needs — payments, languages, emergency numbers, and health services.'}
            </p>
            <Button variant="outline" className="mt-7 inline-flex rounded-full border-teal-400/50 px-6 py-3 font-semibold text-teal-200 hover:bg-teal-400/10" onClick={() => setRegionModalOpen(true)}>
              {t('landing.explore_regions') || 'Explore supported regions'}
            </Button>
          </div>
        </section>

        <section className="px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold">{t('landing.supported_countries') || 'Supported countries'}</h2>
              <p className="mt-2 text-slate-400">{t('landing.more_coming') || 'More regions added regularly. Contact us to request your country.'}</p>
            </div>
            <div className="space-y-6">
              {REGIONS.map(region => {
                const countries = getCountriesForRegion(region.id);
                if (countries.length === 0) return null;
                return (
                  <div key={region.id} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
                    <h3 className="flex items-center gap-2 text-lg font-semibold mb-4">
                      <span className="text-2xl">{region.emoji}</span>
                      {region.label}
                      <span className="ml-auto text-sm text-slate-400 font-normal">{countries.length} {countries.length === 1 ? 'country' : 'countries'}</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {countries.map(c => (
                        <Button
                          key={c.id}
                          variant="outline"
                          size="sm"
                          className={cn(
                            'h-9 rounded-full transition-all',
                            'hover:bg-teal-500/10 hover:border-teal-400/50 hover:text-teal-300',
                            'data-[selected]:bg-teal-500/20 data-[selected]:border-teal-400 data-[selected]:text-teal-300'
                          )}
                          onClick={() => selectMarket(c.id)}
                          data-selected={c.id === selectedRegion}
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

      <footer className="border-t border-slate-800 px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-400 sm:flex-row">
          <span>© {new Date().getFullYear()} MedWallet</span>
          <nav className="flex gap-5">
            <Link to="/legal" className="hover:text-teal-300">{t('common.terms') || 'Terms'}</Link>
            <Link to="/legal/privacy" className="hover:text-teal-300">{t('common.privacy') || 'Privacy'}</Link>
            <Link to="/contact" className="hover:text-teal-300">{t('common.contact') || 'Contact'}</Link>
          </nav>
        </div>
        <p className="mx-auto mt-5 max-w-4xl text-center text-xs text-slate-500">
          {t('landing.medical_disclaimer') || 'MedWallet is an organisational tool and does not replace healthcare professionals or emergency services.'}
        </p>
      </footer>

      {/* Region Selection Modal */}
      {regionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setRegionModalOpen(false)}>
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl border border-slate-700 bg-slate-950" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <h2 className="text-lg font-bold">{t('landing.select_your_region') || 'Select your region'}</h2>
              <button
                className="h-8 w-8 rounded-full hover:bg-slate-800 flex items-center justify-center transition-colors"
                onClick={() => setRegionModalOpen(false)}
                aria-label={t('common.close') || 'Close'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {/* Detected suggestion banner */}
              {detectedCountrySuggestion && (
                <div className="mb-4 p-3 rounded-xl bg-teal-500/10 border border-teal-400/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
                        <Globe2 className="h-5 w-5 text-teal-400" />
                      </div>
                      <div>
                        <p className="font-semibold">{t('landing.detected_region') || 'We detected you might be in'}</p>
                        <p className="text-sm text-slate-400">{detectedCountrySuggestion.name}</p>
                      </div>
                    </div>
                    <Button size="sm" onClick={handleDetectedSuggestion} className="bg-teal-500 hover:bg-teal-600">
                      {t('landing.use_this_region') || 'Use this region'}
                    </Button>
                  </div>
                </div>
              )}

              {/* Browse by region */}
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3 px-1">
                {t('landing.browse_by_region') || 'Browse by region'}
              </h3>
              <div className="space-y-3">
                {REGIONS.map(region => {
                  const countries = getCountriesForRegion(region.id);
                  if (countries.length === 0) return null;
                  return (
                    <div key={region.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="flex items-center gap-2 font-medium">
                          <span className="text-lg">{region.emoji}</span>
                          {region.label}
                        </span>
                        <span className="text-xs text-slate-400">{countries.length} countries</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {countries.map(cntry => (
                                    <Button
                                      key={cntry.id}
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 px-3 text-xs rounded-full hover:bg-teal-500/10 hover:text-teal-300"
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

              {/* All countries flat list */}
              <div className="mt-6 pt-4 border-t border-slate-800">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3 px-1">
                  {t('landing.all_countries') || 'All countries'}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {getAllAvailableCountries().map(cntry => (
                    <Button
                      key={cntry.id}
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 text-xs rounded-full hover:bg-teal-500/10 hover:text-teal-300"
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