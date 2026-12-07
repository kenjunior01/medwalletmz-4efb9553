import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Globe2, Heart, Pill, Users } from '@/components/icons/lucide-compat';
import { useCountry } from '@/contexts/CountryContext';
import { SEOHead } from '@/components/seo';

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

export default function GlobalLanding() {
  const navigate = useNavigate();
  const { country, allCountries, loading, setCountryById } = useCountry();

  const selectMarket = (countryId: string) => {
    setCountryById(countryId);
    if (countryId === 'GB') navigate('/uk');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <SEOHead
        title="MedWallet — Your health, organised across markets"
        description="Organise health records, medication reminders and family care information with MedWallet. A global platform, launching first in the United Kingdom."
        path="/"
      />

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Link to="/landing" className="text-xl font-bold tracking-tight">MedWallet</Link>
        <div className="flex items-center gap-3">
          <label htmlFor="market-select" className="sr-only">Choose your market</label>
          <select
            id="market-select"
            value={country?.id ?? ''}
            onChange={(event) => selectMarket(event.target.value)}
            disabled={loading || allCountries.length === 0}
            className="max-w-44 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 disabled:opacity-60"
          >
            {!country && <option value="">Choose market</option>}
            {allCountries.map((market) => (
              <option key={market.id} value={market.id}>{market.name}</option>
            ))}
          </select>
          <Link to="/auth" className="hidden rounded-full bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 sm:inline-flex">
            Sign in
          </Link>
        </div>
      </header>

      <main>
        <section className="px-5 pb-20 pt-16 text-center md:pb-28 md:pt-24">
          <div className="mx-auto max-w-4xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/10 px-4 py-2 text-sm font-medium text-teal-200">
              <Globe2 className="h-4 w-4" />
              A global platform, shaped for local needs
            </p>
            <h1 className="mt-7 text-4xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
              Your health information,{' '}
              <span className="bg-gradient-to-r from-teal-300 to-indigo-300 bg-clip-text text-transparent">
                all in one place.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-300 md:text-xl">
              Keep health records, medicine reminders and family care information organised, wherever you are.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link
                to="/uk"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-500 to-indigo-500 px-7 py-3.5 font-semibold text-white shadow-lg shadow-teal-500/25 transition-transform hover:scale-105"
              >
                Explore our UK launch <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/app"
                className="rounded-full border border-slate-600 px-7 py-3.5 font-semibold text-slate-200 transition-colors hover:border-teal-400 hover:text-teal-300"
              >
                Open the platform
              </Link>
            </div>
            <p className="mt-5 text-sm text-slate-400">
              The United Kingdom is our first focused launch market. Features and availability vary by region.
            </p>
            <p className="mt-3 text-sm text-slate-300">
              UK plans start at £4.99 per month, with a 14-day trial for eligible new subscribers.
              Monthly PayPal checkout is enabled once the account and billing plans are configured; no annual plans.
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
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-800 bg-slate-900/50 px-5 py-16 text-center">
          <div className="mx-auto max-w-3xl">
            <Heart className="mx-auto h-8 w-8 text-teal-300" />
            <h2 className="mt-4 text-3xl font-bold">Starting with families and carers in the UK.</h2>
            <p className="mt-4 leading-relaxed text-slate-300">
              We are building for multiple regions while tailoring the first launch experience to British families,
              carers and people managing ongoing health needs.
            </p>
            <Link to="/uk/plans" className="mt-7 inline-flex rounded-full border border-teal-400/50 px-6 py-3 font-semibold text-teal-200 hover:bg-teal-400/10">
              View UK monthly plans
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-400 sm:flex-row">
          <span>© {new Date().getFullYear()} MedWallet</span>
          <nav className="flex gap-5">
            <Link to="/legal" className="hover:text-teal-300">Terms</Link>
            <Link to="/legal/privacy" className="hover:text-teal-300">Privacy</Link>
            <Link to="/uk" className="hover:text-teal-300">UK launch</Link>
          </nav>
        </div>
        <p className="mx-auto mt-5 max-w-4xl text-center text-xs text-slate-500">
          MedWallet is an organisational tool and does not replace healthcare professionals or emergency services.
        </p>
      </footer>
    </div>
  );
}
