import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import {
  ArrowRight, Calendar, Heart, Pill, ShieldCheck, Users,
} from '@/components/icons/lucide-compat';
import { SEOHead } from '@/components/seo';
import { useCountry } from '@/contexts/CountryContext';

const FEATURES = [
  {
    icon: Pill,
    title: 'Registos de saúde',
    description: 'Mantenha documentos importantes, receitas e resultados de exames organizados num só lugar.',
  },
  {
    icon: Pill,
    title: 'Lembretes de medicação',
    description: 'Defina lembretes para ajudar você e as pessoas que cuida a manterem-se em dia.',
  },
  {
    icon: Users,
    title: 'Cuidado familiar coordenado',
    description: 'Mantenha as informações de saúde da família juntas e partilhe apenas o necessário.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacidade por design',
    description: 'Escolha o que armazena e o que partilha. A tua informação de saúde é tua.',
  },
];

const PLANS = [
  { slug: 'basic', name: 'Básico', price: '50 MT', description: 'Para manter as tuas informações de saúde pessoais organizadas.' },
  { slug: 'family', name: 'Familiar', price: '120 MT', description: 'Para coordenar informações de saúde em toda a família.' },
  { slug: 'premium', name: 'Premium', price: '250 MT', description: 'Ferramentas adicionais para apoiar o cuidado da tua família.' },
];

export default function Landing() {
  const { country, setCountryById } = useCountry();

  // Não força país — respeita a seleção do usuário ou o default (MZ)
  useEffect(() => {
    if (!country) return;
    if (country.id !== 'GB') setCountryById(country.id);
  }, [country, setCountryById]);

  return (
    <div lang={country?.default_locale?.startsWith('pt') ? 'pt' : 'en'} className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <SEOHead
        title={country?.name ? `MedWallet — ${country.name}` : 'MedWallet — Saúde organizada em um só lugar'}
        description="Mantenha registos de saúde, lembretes de medicação e informações importantes da família organizados em um só lugar."
        path="/"
      />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link to="/" className="text-xl font-black tracking-tight text-foreground">
          MedWallet
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {country?.name}
          </span>
          <Link
            to="/app"
            className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            Abrir plataforma
          </Link>
        </div>
      </header>

      <main className="relative z-10">
        <section className="px-5 pb-20 pt-16 text-center md:pb-28 md:pt-24">
          <div className="mx-auto max-w-4xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-bold text-primary uppercase tracking-tighter">
              <Heart className="h-4 w-4" />
              {country?.name === 'United Kingdom' ? 'Launching first in the United Kingdom' : 'Saúde em ' + country?.name}
            </p>
            <h1 className="mt-7 text-4xl font-black leading-tight sm:text-5xl md:text-6xl">
              {country?.name === 'United Kingdom'
                ? 'Your family’s health,<br/><span className="text-primary">organised in one place.</span>'
                : 'A saúde da tua família,<br/><span className="text-primary">organizada em um só lugar.</span>'}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              Mantenha registos de saúde, lembretes de medicação e informações importantes da família organizados — onde quer que esteja.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground shadow-sm transition-all hover:shadow-medical"
              >
                Criar conta <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-helps"
                className="rounded-xl border border-border bg-transparent px-6 py-3 font-bold text-foreground transition-colors hover:bg-secondary hover:text-primary"
              >
                Explorar MedWallet
              </a>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Um companheiro prático para famílias, cuidadores e pessoas a gerir necessidades de saúde contínuas.
            </p>
          </div>
        </section>

        <section id="how-it-helps" className="px-5 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-widest text-primary/60">Menos pesquisa. Mais tranquilidade.</p>
              <h2 className="mt-3 text-3xl font-black md:text-4xl">A informação da tua família, sempre à mão.</h2>
              <p className="mt-4 text-muted-foreground">
                Desenhado para organização diária e coordenação de cuidados — não para diagnóstico ou tratamento.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <article key={title} className="med-card p-6">
                  <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-secondary/30 px-5 py-16">
          <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-primary/60">Feito para o cuidado familiar</p>
              <h2 className="mt-3 text-3xl font-black">Útil para quem cuida dos outros.</h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                Seja a cuidar de um pai, a apoiar um parceiro ou a gerir os teus próprios compromissos,
                o MedWallet ajuda a tornar os detalhes do dia-a-dia mais simples.
              </p>
            </div>
            <div className="med-card p-6">
              <div className="flex items-start gap-3">
                <Calendar className="mt-1 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h3 className="font-bold">A tua informação de saúde, nos teus termos</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Organize registos e lembretes úteis, depois partilhe apenas a informação que escolher com quem
                    te apoia no cuidado.
                  </p>
                </div>
              </div>
              <p className="mt-6 border-t border-border pt-5 text-xs text-muted-foreground">
                O MedWallet não substitui o NHS, o teu médico de família, outros profissionais de saúde ou serviços de emergência.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} MedWallet</span>
          <nav className="flex gap-5">
            <Link to="/legal" className="transition-colors hover:text-primary">Termos</Link>
            <Link to="/legal/privacy" className="transition-colors hover:text-primary">Privacidade</Link>
            <Link to="/" className="transition-colors hover:text-primary">Plataforma global</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
