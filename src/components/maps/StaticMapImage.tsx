import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface Props {
  origin?: { lat: number; lng: number };
  destination?: { lat: number; lng: number };
  width?: number;
  height?: number;
  zoom?: number;
  className?: string;
}

/** Pin SVG pequeno com letra (U = utilizador, F = destino) — estilo igual ao Google. */
function pinSvg(color: string, label: string): string {
  return `
  <svg width="24" height="30" viewBox="0 0 24 30" style="filter: drop-shadow(0 1px 2px rgba(0,0,0,.35));">
    <path d="M12 1C6.5 1 2 5.4 2 10.8 2 17.8 12 28 12 28s10-10.2 10-17.2C22 5.4 17.5 1 12 1z"
          fill="${color}" stroke="white" stroke-width="1.5"/>
    <text x="12" y="14.5" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="bold" fill="white">${label}</text>
  </svg>`;
}

/**
 * F58 — Mini-mapa GRATUITO com Leaflet + tiles OpenStreetMap (sem chave).
 * Fallback do StaticMapImage quando não existe VITE_GOOGLE_MAPS_API_KEY.
 * Mostra destino (pin verde F), origem (pin vermelho U) e linha tracejada
 * entre os dois quando há rota. Interativo (pan/zoom) e sem custo.
 */
function OsmMiniMap({
  origin,
  destination,
  zoom,
  height,
}: {
  origin?: { lat: number; lng: number };
  destination?: { lat: number; lng: number };
  zoom: number;
  height: number;
}) {
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!divRef.current || mapRef.current) return;
    const center: L.LatLngExpression = destination
      ? [destination.lat, destination.lng]
      : origin
        ? [origin.lat, origin.lng]
        : [-25.9653, 32.5892]; // Maputo por defeito
    const map = L.map(divRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
      keyboard: false,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    const pts: L.LatLngTuple[] = [];
    if (origin) {
      L.marker([origin.lat, origin.lng], {
        icon: L.divIcon({
          html: pinSvg('#dc2626', 'U'),
          className: '!bg-transparent !border-0',
          iconSize: [24, 30],
          iconAnchor: [12, 28],
        }),
        title: 'Origem',
      }).addTo(layer);
      pts.push([origin.lat, origin.lng]);
    }
    if (destination) {
      L.marker([destination.lat, destination.lng], {
        icon: L.divIcon({
          html: pinSvg('#16a34a', 'F'),
          className: '!bg-transparent !border-0',
          iconSize: [24, 30],
          iconAnchor: [12, 28],
        }),
        title: 'Destino',
      }).addTo(layer);
      pts.push([destination.lat, destination.lng]);
    }
    if (origin && destination) {
      L.polyline(
        [[origin.lat, origin.lng], [destination.lat, destination.lng]],
        { color: '#047857', weight: 3, dashArray: '6 8', opacity: 0.85 },
      ).addTo(layer);
    }
    if (pts.length === 2) {
      map.fitBounds(L.latLngBounds(pts).pad(0.35));
    } else if (pts.length === 1) {
      map.setView(pts[0], zoom);
    }
  }, [origin, destination, zoom]);

  return (
    <div
      ref={divRef}
      style={{ width: '100%', height }}
      className="w-full"
      aria-label="Mapa (OpenStreetMap, gratuito)"
    />
  );
}

export function StaticMapImage({ origin, destination, width = 600, height = 300, zoom = 14, className }: Props) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  // ── Ramo Google (só com chave; comportamento anterior mantido) ──────────
  const url = useMemo(() => {
    if (!apiKey) return '';

    let baseUrl = `https://maps.googleapis.com/maps/api/staticmap?size=${width}x${height}&scale=2&key=${apiKey}&language=pt&region=MZ`;

    // Adicionar estilos "MedWallet" (Emerald/Dark)
    baseUrl += `&style=feature:all|element:labels.text.fill|color:0x333333`;
    baseUrl += `&style=feature:landscape|element:geometry|color:0xf5f5f5`;
    baseUrl += `&style=feature:road|element:geometry|color:0xffffff`;
    baseUrl += `&style=feature:water|element:geometry|color:0xc9d2d3`;
    baseUrl += `&style=feature:poi.park|element:geometry|color:0xe5e5e5`;

    if (origin && destination) {
      const markers = `&markers=color:red|label:U|${origin.lat},${origin.lng}&markers=color:green|label:F|${destination.lat},${destination.lng}`;
      const path = `&path=color:0x047857|weight:5|${origin.lat},${origin.lng}|${destination.lat},${destination.lng}`;
      return baseUrl + markers + path;
    } else if (destination) {
      return baseUrl + `&markers=color:green|${destination.lat},${destination.lng}&zoom=${zoom}`;
    }

    return '';
  }, [origin, destination, width, height, zoom, apiKey]);

  // ── Fallback GRATUITO: Leaflet + OpenStreetMap (sem chave) ──────────────
  if (!url) {
    if (!destination && !origin) return null;
    return (
      <div className={`overflow-hidden rounded-2xl bg-muted border border-border ${className}`}>
        <OsmMiniMap origin={origin} destination={destination} zoom={zoom} height={Math.min(height, 260)} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-2xl bg-muted border border-border ${className}`}>
      <img
        src={url}
        alt="Mapa de localização"
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </div>
  );
}
