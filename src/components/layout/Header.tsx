import { useMemo, useEffect, useState, useCallback } from "react";
import { MapPin, ChevronDown, Globe, Languages, Bell } from "@/components/icons/lucide-compat";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation as useAppLocation } from "@/contexts/LocationContext";
import { useCountry, getCountriesByRegion } from "@/contexts/CountryContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { lazy, Suspense } from "react";
const NotificationsPanel = lazy(() => import("@/components/notifications/NotificationsPanel").then(m => ({ default: m.NotificationsPanel })));
function NotificationsFallback() {
  return (
    <Button variant="ghost" size="icon" aria-label="Notifications" className="relative hover:bg-primary/10 rounded-xl transition-all h-9 w-9 no-tap-target" data-size="icon">
      <Bell className="h-4 w-4" />
    </Button>
  );
}
import { cn } from "@/lib/utils";

// Bandeira por código ISO (regional indicator symbols) — sem imagens externas.
// Ex.: 'GB' → 🇬🇧 · 'MZ' → 🇲🇿 · 'PT' → 🇵🇹 · código inválido → globo.
function countryFlag(cc: string | undefined | null): string {
  if (!cc || !/^[A-Z]{2}$/.test(cc)) return "🌍";
  return cc.replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

function getGreeting(locale: string): { text: string; emoji: string } {
  const hour = new Date().getHours();
  const isEnglish = locale.startsWith('en');
  if (hour >= 5 && hour < 12) return { text: isEnglish ? "Good morning" : "Bom dia", emoji: "\u2600\ufe0f" };
  if (hour >= 12 && hour < 18) return { text: isEnglish ? "Good afternoon" : "Boa tarde", emoji: "\ud83c\udf24\ufe0f" };
  return { text: isEnglish ? "Good evening" : "Boa noite", emoji: "\ud83c\udf19" };
}

interface HeaderProps {
  collapsed?: boolean;
}

export function Header({ collapsed = false }: HeaderProps) {
  const { city: selectedCity, setCity: setSelectedCity } = useAppLocation();
  const { country, allCountries, setCountryById, locale, setLocale, t } = useCountry();
  const greeting = useMemo(() => getGreeting(locale), [locale]);
  const { user } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);

  // Scroll detection — only for desktop (mobile uses AppLayout's collapsible header)
  useEffect(() => {
    if (collapsed) return; // Mobile: scroll is handled by AppLayout
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 10);
          ticking = false;
          ticking = true;
        });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll, { passive: true });
  }, [collapsed]);

  const handleLocaleChange = useCallback((l: string) => {
    setLocale(l);
  }, [setLocale]);

  const cities = useMemo(() => {
    if (country?.config?.cities) return country.config.cities;
    if (country?.config?.provinces) return country.config.provinces;
    const defaults: Record<string, string[]> = {
      MZ: ["Maputo", "Beira", "Nampula", "Quelimane", "Tete", "Chimoio", "Pemba", "Inhambane"],
      AO: ["Luanda", "Benguela", "Huambo", "Lubango", "Cabinda"],
      BR: ["São Paulo", "Rio de Janeiro", "Brasília", "Salvador", "Fortaleza"],
      PT: ["Lisboa", "Porto", "Braga", "Coimbra", "Setúbal"],
      ZA: ["Johannesburg", "Cape Town", "Durban", "Pretoria"],
      IN: ["Mumbai", "Delhi", "Bangalore"],
    };
    return defaults[country?.id || "GB"] || ["London"];
  }, [country]);
  const regionLabels: Record<string, string> = {
    africa_south: 'Southern Africa',
    latam: 'Latin America',
    europe: 'Europe',
    asia: 'Asia',
    africa_west: 'West Africa',
    africa_central: 'Central Africa',
    africa_east: 'East Africa',
    africa_north: 'North Africa',
  };
  const countryNames = useMemo(() => new Intl.DisplayNames(['en'], { type: 'region' }), []);

  useEffect(() => {
    if (cities.length > 0 && !cities.includes(selectedCity)) {
      setSelectedCity(cities[0]);
    }
  }, [cities, selectedCity, setSelectedCity]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border/50 safe-area-top",
        isScrolled && "shadow-sm"
      )}
    >
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 h-12">
        {/* Location selector */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-1.5 px-2 h-auto py-1 hover:bg-muted rounded-xl transition-colors min-w-0">
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <MapPin className="h-3 w-3 text-primary" />
                </div>
                <div className="flex flex-col items-start min-w-0">
                  <span className="text-[10px] text-muted-foreground font-medium leading-tight truncate hidden sm:block">
                    {countryFlag(country?.id)} {country?.id === 'GB' ? 'Location' : t("header.deliver_at")}
                  </span>
                  <span className="font-bold text-sm leading-tight truncate max-w-[120px]">{selectedCity}</span>
                </div>
                <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52 rounded-xl p-1">
              {cities.map((city) => (
                <DropdownMenuItem key={city} onClick={() => setSelectedCity(city)} className={`rounded-lg py-2.5 px-3 cursor-pointer ${city === selectedCity ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                  <MapPin className="h-4 w-4 mr-2" />{city}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Center — greeting (desktop only) */}
        <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-2 pointer-events-none">
          <span className="text-xs text-muted-foreground font-semibold">
            {greeting.emoji} {locale.startsWith('en')
              ? greeting.text
              : t(`header.greetings.${greeting.text.toLowerCase().replace(" ", "_")}`)}
          </span>
        </div>

        {/* Mobile greeting pill — compact */}
        <span className="md:hidden text-[10px] bg-primary/5 px-2 py-0.5 rounded-full text-muted-foreground truncate">
          {greeting.emoji} {greeting.text.split(",")[0]}
        </span>

        {/* Right actions — compact on mobile */}
        <div className="flex items-center gap-0.5 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t("header.select_language")} className="h-8 w-8 rounded-xl hover:bg-muted no-tap-target" data-size="icon">
                <Languages className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 rounded-xl p-1">
              {country && country.supported_locales.length > 1 && (
                <div className="pb-1 mb-1 border-b border-border/50">
                  <p className="text-[10px] font-bold uppercase text-muted-foreground px-2 pt-1 tracking-wider">
                    {locale.startsWith('en') ? 'Language' : 'Idioma'}
                  </p>
                  {country.supported_locales.map((l) => {
                    const labels: Record<string, string> = { pt: "Português", en: "English", es: "Español", fr: "Français", af: "Afrikaans", sw: "Kiswahili", am: "አማርኛ", hi: "हिन्दी", "pt-BR": "Português (BR)", emk: "Emakhuwa", tsn: "Xichangana", seh: "Cisena", elo: "Elomwe", chw: "Echuwabo" };
                    return (
                      <DropdownMenuItem key={l} onClick={() => handleLocaleChange(l)} className={`rounded-lg py-2 px-3 cursor-pointer font-bold text-xs ${l === locale ? "bg-primary text-primary-foreground" : ""}`}>
                        {labels[l] || l}
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              )}
              {allCountries.length > 1 && (() => {
                const regionGroups = getCountriesByRegion(allCountries);
                return regionGroups.map((group) => (
                  <div key={group.id}>
                    <p className="text-[10px] font-bold uppercase text-muted-foreground px-2 pt-1 tracking-wider">
                      {group.emoji} {locale.startsWith('en') ? regionLabels[group.id] || group.label : group.label}
                    </p>
                    {group.items.map((c) => (
                      <DropdownMenuItem key={c.id} onClick={() => setCountryById(c.id)} className={`rounded-lg py-2 px-3 cursor-pointer ${c.id === country?.id ? "bg-primary text-primary-foreground" : ""}`}>
                        {countryFlag(c.id)} {locale.startsWith('en') ? countryNames.of(c.id) || c.name : c.name}
                      </DropdownMenuItem>
                    ))}
                  </div>
                ));
              })()}
            </DropdownMenuContent>
          </DropdownMenu>
          <ThemeToggle />
          <Suspense fallback={<NotificationsFallback />}><NotificationsPanel /></Suspense>
        </div>
      </div>
    </header>
  );
}
