import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useCountry } from '@/contexts/CountryContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin, Loader2 } from "@/components/icons/lucide-compat";
import { reverseGoogleAddress, selectGoogleAddress, suggestGoogleAddresses, type AddressSuggestion } from '@/lib/googlePlaces';

interface Props {
  value: string;
  onChange: (value: string, info?: { lat: number; lng: number; neighborhood?: string }) => void;
  placeholder?: string;
  label?: string;
}

export function GoogleAddressInput({ value, onChange, placeholder, label = "Endereço de Entrega" }: Props) {
  const { user } = useAuth();
  const { country } = useCountry();
  const id = useId();
  const [isLoading, setIsLoading] = useState(false);
  const [enabledFor, setEnabledFor] = useState<string | null>(null);
  const enabled = Boolean(user) && enabledFor === user?.id;
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const interactionToken = useRef<string | null>(null);
  const request = useRef(0);

  useEffect(() => {
    const version = ++request.current;
    setSuggestions([]);
    if (!enabled || query.trim().length < 3) return;
    let active = true;
    const timer = setTimeout(() => {
      const token = interactionToken.current ?? (interactionToken.current = crypto.randomUUID());
      void suggestGoogleAddresses(query.trim(), token, country?.id || 'MZ').then(results => {
        if (active && version === request.current) setSuggestions(results);
      }).catch(e => {
        if (active && version === request.current) setError(e instanceof Error ? e.message : 'Sugestões indisponíveis. Pode escrever a morada manualmente.');
      });
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [query, enabled, country?.id]);

  const choose = async (suggestion: AddressSuggestion) => {
    if (!interactionToken.current) return;
    ++request.current;
    setIsLoading(true);
    setSuggestions([]);
    setQuery('');
    setError(null);
    try {
      const result = await selectGoogleAddress(suggestion, interactionToken.current);
      onChange(result.address, { lat: result.lat, lng: result.lng, neighborhood: result.neighborhood });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível selecionar a morada. Escreva-a manualmente.');
    } finally {
      interactionToken.current = null;
      setIsLoading(false);
    }
  };

  const handleGetCurrentLocation = () => {
    setError(null);
    if (!user) { setError('Entre na sua conta para consultar a morada da sua localização.'); return; }
    if (!navigator.geolocation) { setError('A localização não está disponível neste dispositivo. Escreva a morada manualmente.'); return; }
    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const place = await reverseGoogleAddress(latitude, longitude);
          setQuery('');
          onChange(place.address, { lat: latitude, lng: longitude, neighborhood: place.neighborhood });
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Não foi encontrada uma morada. Escreva-a manualmente.');
        } finally {
          setIsLoading(false);
        }
      },
      () => { setIsLoading(false); setError('Não foi possível obter a localização. Permita o acesso ou escreva a morada manualmente.'); },
      { timeout: 15000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        <button
          type="button"
          onClick={handleGetCurrentLocation}
          className="text-[10px] text-primary font-bold flex items-center gap-1 hover:underline"
          disabled={isLoading}
        >
          {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <MapPin className="h-3 w-3" />}
          Usar localização atual
        </button>
      </div>
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id={id}
          value={value}
          role={enabled ? 'combobox' : undefined}
          aria-autocomplete={enabled ? 'list' : undefined}
          aria-expanded={enabled ? suggestions.length > 0 : undefined}
          aria-controls={enabled ? `${id}-suggestions` : undefined}
          onChange={(e) => { onChange(e.target.value); setQuery(e.target.value); setError(null); }}
          disabled={isLoading}
          placeholder={placeholder || "Pesquise rua, bairro ou local..."}
          className="pl-10 h-12"
        />
      </div>
      {user && !enabled && (
        <button type="button" className="text-xs text-primary underline" onClick={() => { setEnabledFor(user.id); setQuery(value); setError(null); }}>
          Ativar sugestões Google
        </button>
      )}
      {suggestions.length > 0 && (
        <ul id={`${id}-suggestions`} role="listbox" aria-label="Sugestões de moradas Google" className="rounded-xl border bg-popover text-popover-foreground shadow-md">
          {suggestions.map(suggestion => (
            <li key={suggestion.placeId} role="presentation">
              <button type="button" role="option" aria-selected={false} className="w-full p-3 text-left text-sm hover:bg-accent/10 focus:bg-accent/10" onClick={() => void choose(suggestion)}>
                {suggestion.text}
              </button>
            </li>
          ))}
        </ul>
      )}
      {user && <p className="text-xs text-muted-foreground">Sugestões e localização consultam Google apenas a pedido e podem gerar custos. Pode escrever a morada manualmente.</p>}
      {enabled && <p className="text-xs text-muted-foreground">Google Maps</p>}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
