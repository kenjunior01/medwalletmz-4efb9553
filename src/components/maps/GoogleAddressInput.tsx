import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin, Loader2 } from "@/components/icons/lucide-compat";
import { reverseGeocodeOsm } from '@/lib/openStreetMap';
import { logger } from '@/lib/logger';

interface Props {
  value: string;
  onChange: (value: string, info?: { lat: number; lng: number; neighborhood?: string }) => void;
  placeholder?: string;
  label?: string;
}

export function GoogleAddressInput({ value, onChange, placeholder, label = "Endereço de Entrega" }: Props) {
  const [isLoading, setIsLoading] = useState(false);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const place = await reverseGeocodeOsm(latitude, longitude);
          const area = place?.address as Record<string, string> | undefined;
          const neighborhood = area?.suburb || area?.neighbourhood || area?.quarter || area?.city_district;
          onChange(place?.displayName || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, { lat: latitude, lng: longitude, neighborhood });
        } catch (e) {
          logger.error('Geocoding error', { error: e });
          onChange(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, { lat: latitude, lng: longitude });
        } finally {
          setIsLoading(false);
        }
      },
      () => setIsLoading(false)
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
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
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || "Pesquise rua, bairro ou local..."}
          className="pl-10 h-12"
        />
      </div>
    </div>
  );
}
