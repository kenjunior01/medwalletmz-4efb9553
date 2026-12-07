import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import {
  ArrowRight, Calendar, FileText, Heart, Pill, ShieldCheck, Users,
} from '@/components/icons/lucide-compat';
import { SEOHead } from '@/components/seo';
import AnimatedBackground from '@/components/brand/AnimatedBackground';
import { useCountry } from '@/contexts/CountryContext';

const FEATURES = [
  {
    icon: FileText,
    title: 'Health records, together',
    description: 'Keep important documents, prescriptions and test results organised in one place.',
  },
  {
    icon: Pill,
    title: 'Medication reminders',
    description: 'Set reminders to help you and the people you care for stay on track.',
  },
  {
    icon: Users,
    title: 'Family care coordination',
    description: 'Keep family health information together and share selected details when needed.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy-conscious by design',
    description: 'Choose what you store and what you share. Your health information remains yours.',
  },
];

const PLANS = [
  { slug: 'basic', name: 'Basic', price: '£4.99', description: 'For keeping your personal health information organised.' },
  { slug: 'family', name: 'Family', price: '£7.99', description: 'For coordinating health information across your family.' },
  { slug: 'premium', name: 'Premium', price: '£12.99', description: 'For additional tools to support your family’s care.' },
];

export default function Landing() {
  const { setCountryById } = useCountry();

  useEffect(() => {
    setCountryById('GB');
  }, [setCountryById]);

  return (
    <div lang="en-GB" className="relative min-h-screen overflow-x-hidden bg-slate-950 text-white">
      <AnimatedBackground variant="hero" className="fixed inset-0" />
      <SEOHead
        title="MedWallet UK — Your family’s health, organised"
        description="Keep family health records, medication reminders and important information organised in one simple place. MedWallet is launching first in the UK."
        path="/uk"
      />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link to="/uk" className="text-xl font-bold tracking-tight text-white">
          MedWallet
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-slate-300 sm:inline">🇬🇧 United Kingdom first</span>
          <Link
            to="/"
            className="rounded-full border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-teal-400 hover:text-teal-300"
          >
            Global platform
          </Link>
        </div>
      </header>

      <main className="relative z-10">
        <section className="px-5 pb-20 pt-16 text-center md:pb-28 md:pt-24">
          <div className="mx-auto max-w-4xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/10 px-4 py-2 text-sm font-medium text-teal-200">
              <Heart className="h-4 w-4" />
              Launching first in the United Kingdom
            </p>
            <h1 className="mt-7 text-4xl font-extrabold leading-tight sm:text-5xl md:text-6xl">
              Your family’s health,{' '}
              <span className="bg-gradient-to-r from-teal-300 to-indigo-300 bg-clip-text text-transparent">
                organised in one place.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-300 md:text-xl">
              Keep health records, medication reminders and important family information together — wherever life takes you.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-500 to-indigo-500 px-7 py-3.5 font-semibold text-white shadow-lg shadow-teal-500/25 transition-transform hover:scale-105"
              >
                Create an account <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-helps"
                className="rounded-full border border-slate-600 px-7 py-3.5 font-semibold text-slate-200 transition-colors hover:border-teal-400 hover:text-teal-300"
              >
                Explore MedWallet
              </a>
            </div>
            <p className="mt-5 text-sm text-slate-400">
              A practical companion for families, carers and people managing ongoing health needs.
            </p>
          </div>
        </section>

        <section id="how-it-helps" className="px-5 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-teal-300">Less searching. More peace of mind.</p>
              <h2 className="mt-3 text-3xl font-bold md:text-4xl">The information your family needs, close at hand.</h2>
              <p className="mt-4 text-slate-400">
                Designed for everyday organisation and care coordination — not diagnosis or treatment.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 backdrop-blur">
                  <div className="mb-5 inline-flex rounded-xl bg-teal-400/10 p-3 text-teal-300">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-slate-800 bg-slate-900/50 px-5 py-16">
          <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">Made for family care</p>
              <h2 className="mt-3 text-3xl font-bold">Helpful for the people who help others.</h2>
              <p className="mt-4 leading-relaxed text-slate-300">
                Whether you are looking after a parent, supporting a partner or keeping track of your own appointments,
                MedWallet helps make the everyday details easier to manage.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-6">
              <div className="flex items-start gap-4">
                <Calendar className="mt-1 h-6 w-6 shrink-0 text-teal-300" />
                <div>
                  <h3 className="font-semibold">Your health information, on your terms</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Organise useful records and reminders, then share only the information you choose with the people
                    supporting your care.
                  </p>
                </div>
              </div>
              <p className="mt-6 border-t border-slate-800 pt-5 text-xs leading-relaxed text-slate-500">
                MedWallet does not replace the NHS, your GP, other healthcare professionals or emergency services.
              </p>
            </div>
          </div>
        </section>

        <section id="pricing" className="px-5 py-20">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-teal-300">UK launch pricing</p>
              <h2 className="mt-3 text-3xl font-bold md:text-4xl">Simple plans, in pounds.</h2>
              <p className="mt-4 text-slate-400">Straightforward monthly pricing for the UK launch.</p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {PLANS.map((plan) => (
                <article key={plan.name} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center">
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <p className="mt-4 text-4xl font-extrabold text-white">{plan.price}</p>
                  <p className="mt-1 text-sm text-slate-400">per month</p>
                  <p className="mt-4 min-h-12 text-sm leading-relaxed text-slate-300">{plan.description}</p>
                  {plan.slug === 'family' && (
                    <span className="mt-4 inline-block rounded-full bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-200">
                      Recommended for families
                    </span>
                  )}
                  <Link
                    to={`/uk/plans?plan=${plan.slug}`}
                    className="mt-6 inline-flex w-full items-center justify-center rounded-full border border-teal-400/50 px-4 py-2.5 text-sm font-semibold text-teal-200 transition-colors hover:bg-teal-400/10"
                  >
                    View monthly plan
                  </Link>
                </article>
              ))}
            </div>
            <p className="mx-auto mt-6 max-w-3xl text-center text-sm leading-relaxed text-amber-200/90">
              Each monthly plan includes a 14-day free trial for eligible new subscribers. After the trial, PayPal renews at the displayed monthly price. No annual billing.
            </p>
          </div>
        </section>

        <section className="bg-gradient-to-br from-teal-700 to-indigo-700 px-5 py-16 text-center">
          <h2 className="text-3xl font-bold md:text-4xl">A global platform, starting with families in the UK.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-teal-50/90">
            MedWallet is built for multiple markets. We are focusing our first launch experience on the United Kingdom,
            while keeping the wider platform available to other regions.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/auth"
              className="rounded-full bg-white px-7 py-3.5 font-semibold text-teal-800 transition-transform hover:scale-105"
            >
              Get started
            </Link>
            <Link
              to="/"
              className="rounded-full border border-white/40 px-7 py-3.5 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Open the global platform
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-800 px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-400 sm:flex-row">
          <span>© {new Date().getFullYear()} MedWallet</span>
          <nav className="flex gap-5">
            <Link to="/legal" className="transition-colors hover:text-teal-300">Terms</Link>
            <Link to="/legal/privacy" className="transition-colors hover:text-teal-300">Privacy</Link>
            <Link to="/" className="transition-colors hover:text-teal-300">Global platform</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
