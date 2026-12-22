/**
 * OpenStreetMap — mapa universal e gratuito para TODAS as regiões.
 *
 * Não requer API key. Cobertura global (Moçambique, Brasil, Portugal,
 * Reino Unido, Angola, África do Sul, Índia e todos os países).
 * Usa Leaflet (já instalado no projeto) com tiles do OpenStreetMap.
 *
 * Funciona como substituto direto do GoogleMap quando não há chave do Google
 * configurada, ou como mapa principal em regiões onde o Google Maps Platform
 * não está disponível ou é caro.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Ícones personalizados do Leaflet (evita erro de ícone ausente)
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: icon,
  iconUrl: icon,
  shadowUrl: iconShadow,
});

interface OSMMarker {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  description?: string;
  type?: 'hospital' | 'clinic' | 'laboratory' | 'pharmacy' | 'veterinary';
  color?: string;
}

interface OSMMapProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  markers?: OSMMarker[];
  height?: number | string;
  className?: string;
  onMarkerClick?: (marker: OSMMarker) => void;
  followFirstMarker?: boolean;
}

const DEFAULT_CENTER = { lat: -25.9692, lng: 32.5732 }; // Maputo

// Cores por tipo de instituição
const TYPE_COLORS: Record<string, string> = {
  hospital: '#dc2626',      // vermelho
  clinic: '#0f766e',        // verde-teal
  laboratory: '#1d4ed8',    // azul
  pharmacy: '#d97706',      // laranja
  veterinary: '#7c3aed',    // roxo
};

export function OpenStreetMap({
  center = DEFAULT_CENTER,
  zoom = 13,
  markers = [],
  height = 300,
  className,
  onMarkerClick,
  followFirstMarker = true,
}: OSMMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const initializedRef = useRef(false);

  // Inicializar o mapa apenas uma vez
  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    markerLayerRef.current = layerGroup;
    mapRef.current = map;
    initializedRef.current = true;
    setIsLoaded(true);

    // Seguir primeiro marcador se solicitado
    if (followFirstMarker && markers.length > 0) {
      map.setView([markers[0].lat, markers[0].lng], zoom);
    }

    return () => {
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
      initializedRef.current = false;
      setIsLoaded(false);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Atualizar marcadores sempre que mudarem
  const updateMarkers = useCallback(() => {
    if (!mapRef.current || !markerLayerRef.current) return;

    // Limpar marcadores existentes
    markerLayerRef.current.clearLayers();

    // Adicionar novos marcadores
    markers.forEach((mk) => {
      const color = mk.color || TYPE_COLORS[mk.type || 'clinic'] || '#0f766e';
      const icon = L.divIcon({
        className: 'osm-custom-marker',
        html: `
          <div style="
            background-color: ${color};
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 3px solid #ffffff;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <span style="color:#ffffff; font-weight:bold; font-size:10px; line-height:1;">
              ${mk.type?.charAt(0).toUpperCase() || '•'}
            </span>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        popupAnchor: [0, -12],
      });

      const marker = L.marker([mk.lat, mk.lng], { icon }).addTo(markerLayerRef.current!);

      if (mk.title || mk.description) {
        marker.bindPopup(
          `<div style="min-width:160px; font-family:Inter,sans-serif;">` +
          `<strong style="font-size:14px">${mk.title || 'Instituição'}</strong>` +
          (mk.description ? `<br/><span style="font-size:12px;color:#555">${mk.description}</span>` : '') +
          (mk.type ? `<br/><span style="font-size:11px;text-transform:uppercase;color:${color};font-weight:600">${mk.type}</span>` : '') +
          `</div>`,
          { className: 'osm-popup' }
        );
      }

      if (onMarkerClick) {
        marker.on('click', () => onMarkerClick(mk));
      }
    });

    // Ajustar bounds para mostrar todos os marcadores
    if (markers.length > 0 && mapRef.current) {
      const bounds = L.latLngBounds(
        markers.map((m) => [m.lat, m.lng])
      );
      mapRef.current.fitBounds(bounds, { padding: [40, 40] });
    }

    if (followFirstMarker && markers.length > 0 && mapRef.current) {
      mapRef.current.setView([markers[0].lat, markers[0].lng], zoom);
    }
  }, [markers, zoom, onMarkerClick, followFirstMarker]);

  useEffect(() => {
    if (isLoaded) {
      updateMarkers();
    }
  }, [isLoaded, updateMarkers]);

  // Ajustar centro se mudar
  useEffect(() => {
    if (mapRef.current && !markers.length) {
      mapRef.current.setView([center.lat, center.lng], zoom);
    }
  }, [center.lat, center.lng, zoom, markers.length]);

  if (loadError) {
    return (
      <div className={className} style={{ width: '100%', height }}>
        <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed bg-muted/40 p-4 text-center text-sm text-muted-foreground">
          {loadError}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: '100%', height, display: isLoaded ? 'block' : 'none' }}
    >
      {!isLoaded && (
        <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed bg-muted/40 p-4">
          <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <div className="h-3 w-3/4 animate-pulse rounded-full bg-slate-200" />
            <span>A carregar mapa…</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default OpenStreetMap;
