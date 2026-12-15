import { useState } from "react";
import { Wind, AlertCircle, CloudRain, ThermometerSun } from "@/components/icons/lucide-compat";
import { Card } from "@/components/ui/card";
import { useLocation } from "@/contexts/LocationContext";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { fetchEnvironmentalHealth } from "@/lib/googleEnvironmental";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import type { EnvironmentalData } from "@/lib/googleEnvironmental";

export function AirQualityWidget() {
  const { coordinates, requestLocation, loading: locationLoading } = useLocation();
  const { user } = useAuth();
  const [envData, setEnvData] = useState<EnvironmentalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEnvironmentalData = async () => {
    setError(null);
    if (!user) {
      setError("Inicia sessão para consultar dados ambientais.");
      return;
    }
    if (!coordinates) {
      requestLocation();
      setError("Permite a localização e volta a selecionar consultar.");
      return;
    }

    setLoading(true);
    try {
      setEnvData(await fetchEnvironmentalHealth(coordinates.latitude, coordinates.longitude));
    } catch (fetchError) {
      setEnvData(null);
      setError(fetchError instanceof Error ? fetchError.message : "Não foi possível carregar os dados ambientais.");
    } finally {
      setLoading(false);
    }
  };

  const getAqiColor = (aqi: number) => {
    if (aqi <= 50) return "text-emerald-600 bg-emerald-500/10 border-emerald-500/20";
    if (aqi <= 100) return "text-amber-600 bg-amber-500/10 border-amber-500/20";
    return "text-destructive bg-destructive/10 border-destructive/20";
  };

  return (
    <section className="px-4 mt-5">
      <Card className={cn(
        "p-4 border shadow-sm relative overflow-hidden transition-all duration-500",
        envData?.aqi === null || !envData ? "border-border" : getAqiColor(envData.aqi)
      )}>
        <div className="flex gap-4 relative z-10">
          <div className="h-12 w-12 rounded-2xl bg-white/40 dark:bg-black/20 backdrop-blur flex items-center justify-center shrink-0 shadow-sm">
            {envData?.temp !== null && envData?.temp !== undefined && envData.temp > 30 ? (
              <ThermometerSun className="h-6 w-6 animate-pulse" />
            ) : (
              <Wind className="h-6 w-6" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">Saúde & Ambiente</h3>
                {envData?.aqi !== null && envData?.aqi !== undefined && (
                  <Badge variant="outline" className="text-[9px] bg-white/50 border-0 font-bold">AQI {Math.round(envData.aqi)}</Badge>
                )}
              </div>
              {envData?.temp !== null && envData?.temp !== undefined && (
                <span className="text-sm font-black">{envData.temp}°C</span>
              )}
            </div>

            {envData && (
              <>
                <p className="text-[12px] leading-snug mt-1.5 font-semibold text-foreground/90">
                  {envData.recommendation}
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Fonte: {envData.source}. AQI: {envData.category}. Leituras — ar: {envData.sourceTimestamps.airQuality ?? "indisponível"}; clima: {envData.sourceTimestamps.weather ?? "indisponível"}.
                </p>
                <div className="mt-3 space-y-1.5">
                  {envData.alerts.map((alert, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[10px] opacity-90 bg-white/20 dark:bg-black/10 p-2 rounded-lg border border-white/20">
                      <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
                      <span className="font-medium">{alert.message}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <p className="text-xs text-muted-foreground mt-2">
              A localização aproximada é enviada à Open-Meteo apenas quando selecionas consultar. Não são enviados sintomas.
            </p>
            {error && <p role="alert" className="text-xs text-destructive mt-2">{error}</p>}
            <Button className="mt-3" size="sm" onClick={loadEnvironmentalData} disabled={loading || locationLoading}>
              {loading || locationLoading ? "A consultar..." : coordinates ? "Consultar dados locais" : "Permitir localização"}
            </Button>
          </div>
        </div>

        <div className="absolute -right-4 -bottom-4 opacity-5">
          <CloudRain className="h-24 w-24" />
        </div>
      </Card>
    </section>
  );
}

