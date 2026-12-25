import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCountry } from "@/contexts/CountryContext";
import {
  Stethoscope, Pill, Building2, Truck, ShieldCheck, Users, Calendar,
  ClipboardList, TrendingUp, ArrowRight, Package, Activity,
} from "@/components/icons/lucide-compat";
import type { AppRole } from "@/hooks/useUserRole";

type Cta = { label: string; icon: any; to: string; variant?: "default" | "secondary" };
type Config = {
  tag: string;
  title: string;
  subtitle: string;
  ctas: Cta[];
  metrics?: { label: string; icon: any }[];
  accent: string;
};

function pickRole(roles: AppRole[]): AppRole {
  const priority: AppRole[] = ["admin", "doctor", "clinic", "store_owner", "driver", "customer"];
  return priority.find(r => roles.includes(r)) || "customer";
}

const CONFIGS: Partial<Record<AppRole, Config>> = {
  admin: {
    tag: "Painel Admin",
    title: "Governa toda a plataforma",
    subtitle: "Curadoria, utilizadores, transações e configurações num só sítio.",
    accent: "bg-slate-900",
    ctas: [
      { label: "Dashboard", icon: TrendingUp, to: "/admin" },
      { label: "Curadoria", icon: ClipboardList, to: "/admin/curation", variant: "secondary" },
      { label: "Utilizadores", icon: Users, to: "/admin/users", variant: "secondary" },
    ],
    metrics: [
      { label: "Multi-role", icon: ShieldCheck },
      { label: "Auditoria", icon: Activity },
    ],
  },
  doctor: {
    tag: "Médico",
    title: "Os teus pacientes esperam-te",
    subtitle: "Consultas, receitas digitais e disponibilidade — a partir de qualquer dispositivo.",
    accent: "bg-primary",
    ctas: [
      { label: "Agenda", icon: Calendar, to: "/doctor/availability" },
      { label: "Pacientes", icon: Users, to: "/doctor/patients", variant: "secondary" },
      { label: "Receitar", icon: ClipboardList, to: "/doctor/prescriptions/new", variant: "secondary" },
    ],
    metrics: [{ label: "Recebes em moeda local", icon: TrendingUp }],
  },
  clinic: {
    tag: "Clínica / Hospital",
    title: "Cresce com a MedWallet",
    subtitle: "Gere equipa clínica, agenda partilhada e admissões digitais.",
    accent: "bg-primary",
    ctas: [
      { label: "Dashboard", icon: Building2, to: "/clinic/dashboard" },
      { label: "Equipa médica", icon: Stethoscope, to: "/clinic/dashboard", variant: "secondary" },
    ],
    metrics: [{ label: "Multi-médico", icon: Users }],
  },
  store_owner: {
    tag: "Farmácia",
    title: "Vende com receita digital",
    subtitle: "Pedidos prioritários, cadeia de frio e liquidação diária na tua carteira.",
    accent: "bg-pharmacy",
    ctas: [
      { label: "Pedidos", icon: Package, to: "/store/orders" },
      { label: "Produtos", icon: Pill, to: "/store/products", variant: "secondary" },
      { label: "Relatórios", icon: TrendingUp, to: "/store/reports", variant: "secondary" },
    ],
  },
  driver: {
    tag: "Motorista",
    title: "Entregas prontas para ti",
    subtitle: "Aceita rotas, entrega medicamentos e recebe direto na carteira.",
    accent: "bg-secondary",
    ctas: [
      { label: "Novas entregas", icon: Truck, to: "/driver/dashboard" },
      { label: "Histórico", icon: ClipboardList, to: "/driver/history", variant: "secondary" },
    ],
  },
  insurance: {
    tag: "Seguradora",
    title: "Gere os teus Planos de Saúde",
    subtitle: "Cria planos, valida membros e acompanha o uso dos serviços.",
    accent: "bg-blue-700",
    ctas: [
      { label: "Painel Seguros", icon: ShieldCheck, to: "/insurance/dashboard" },
      { label: "Meus Planos", icon: ClipboardList, to: "/insurance/dashboard", variant: "secondary" },
    ],
    metrics: [{ label: "Segurança total", icon: ShieldCheck }],
  },
  customer: {
    tag: "Paciente",
    title: "Saúde e farmácia numa só carteira",
    subtitle: "Meddy Consulta, médicos verificados e entregas 24/7 na tua cidade.",
    accent: "bg-primary",
    ctas: [
      { label: "Meddy Consulta", icon: Activity, to: "/health/triage" },
      { label: "Médicos", icon: Stethoscope, to: "/health/doctors", variant: "secondary" },
    ],
  },
};

export function RoleHero({ roles, name }: { roles: AppRole[]; name?: string }) {
  const navigate = useNavigate();
  const { t } = useCountry();
  const role = pickRole(roles);

  // Custom config override for dynamic translations
  const cfg = { ...CONFIGS[role] };
  if (role === 'customer') {
    cfg.title = t('home.hero_title');
    cfg.subtitle = t('home.hero_subtitle');
  }

  return (
    <section className="px-4 pt-3">
      <div className={`relative rounded-3xl overflow-hidden ${cfg.accent} p-6 text-white shadow-sm`}>
        <div className="absolute inset-y-0 right-0 w-1/3 border-l border-white/10" aria-hidden />
        <div className="relative">
          <Badge className="bg-white text-primary border-0 mb-2 text-[10px] tracking-wider uppercase">
            {cfg.tag}{name ? ` · Olá, ${name}` : ''}
          </Badge>
          <h1 className="text-3xl font-black leading-[1.05]">{cfg.title}</h1>
          <p className="text-sm opacity-85 mt-2 max-w-[320px]">{cfg.subtitle}</p>

          <div className="flex flex-wrap gap-2 mt-5">
            {cfg.ctas.map((c, i) => {
              const Icon = c.icon;
              return (
                <Button
                  key={c.label}
                  size="sm"
                  onClick={() => navigate(c.to)}
                  className={
                    i === 0
                      ? "bg-white text-primary hover:bg-white/90 font-bold"
                      : "bg-transparent hover:bg-white/10 text-white border border-white/40"
                  }
                >
                  <Icon className="h-4 w-4 mr-1.5" /> {c.label}
                </Button>
              );
            })}
          </div>

          {cfg.metrics && (
            <div className="flex items-center gap-3 mt-5 pt-4 border-t border-white/15 text-[10px] opacity-80">
              {cfg.metrics.map(m => {
                const Icon = m.icon;
                return (
                  <span key={m.label} className="flex items-center gap-1">
                    <Icon className="h-3 w-3" /> {m.label}
                  </span>
                );
              })}
              <span className="ml-auto flex items-center gap-1 font-bold">
                Abrir <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
