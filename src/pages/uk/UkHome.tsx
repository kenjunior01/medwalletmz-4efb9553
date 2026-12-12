import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Calendar, FileText, HeartPulse, Pill, ShieldCheck, Users,
} from '@/components/icons/lucide-compat';
import { useAuth } from '@/contexts/AuthContext';
import { SEOHead } from '@/components/seo';

const QUICK_LINKS = [
  {
    icon: HeartPulse,
    title: 'Find hospitals & pharmacies',
    description: 'Browse official institutions and current Google information across the UK.',
    to: '/uk/institutions',
  },
  {
    icon: FileText,
    title: 'Health records',
    description: 'Keep important health documents together.',
    to: '/health/records',
  },
  {
    icon: Pill,
    title: 'Medication',
    description: 'Review your medicines and reminders.',
    to: '/health/meds',
  },
  {
    icon: Users,
    title: 'Family care',
    description: 'Organise care information for your family.',
    to: '/health/family',
  },
  {
    icon: Calendar,
    title: 'Appointments',
    description: 'View and manage your consultations.',
    to: '/health/consultations',
  },
];

export default function UkHome() {
  const { user } = useAuth();

  return (
    <main lang="en-GB" className="min-h-full space-y-6 px-4 py-6 md:px-6">
      <SEOHead
        title="MedWallet UK — Your health, organised"
        description="Organise health records, medication reminders and family care information in one place."
        path="/app"
      />

      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-teal-950 p-6 text-white md:p-9">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-200">United Kingdom</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-extrabold md:text-4xl">
          Your family’s health, organised in one place.
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-slate-200">
          Keep health records, medication reminders and important family information together.
        </p>
        {!user && (
          <Link
            to="/auth"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-teal-300 px-5 py-3 font-semibold text-slate-950 hover:bg-teal-200"
          >
            Create an account <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </section>

      <section aria-label="Emergency and urgent help" className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <h2 className="font-bold text-red-700 dark:text-red-300">Need urgent help?</h2>
            <p className="mt-1 text-sm leading-relaxed">
              Call <a className="font-bold underline" href="tel:999">999 or 112</a> if anyone is in immediate danger.
              For urgent medical advice that is not an emergency, contact{' '}
              <a className="font-bold underline" href="https://111.nhs.uk/" target="_blank" rel="noopener noreferrer">NHS 111</a>.
            </p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold">Your health tools</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose what you would like to organise.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {QUICK_LINKS.map(({ icon: Icon, title, description, to }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-primary/5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Icon className="mb-4 h-6 w-6 text-primary" />
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
          <div>
            <h2 className="font-bold">Monthly plans in GBP</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Plans start at £4.99 per month. Eligible new subscribers can try a plan for 14 days.
            </p>
          </div>
        </div>
        <Link to="/uk/plans" className="inline-flex shrink-0 items-center gap-2 font-semibold text-primary hover:underline">
          View plans <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <HeartPulse className="mt-0.5 h-4 w-4 shrink-0" />
        MedWallet helps organise health information. It does not provide a diagnosis or replace your GP,
        the NHS, a qualified healthcare professional or emergency services.
      </p>
    </main>
  );
}
