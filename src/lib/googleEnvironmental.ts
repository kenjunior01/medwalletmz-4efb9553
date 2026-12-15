import { supabase } from "@/integrations/supabase/client";

export interface EnvironmentalData {
  aqi: number | null;
  category: string;
  temp: number | null;
  condition: string;
  recommendation: string;
  alerts: { type: string; message: string }[];
  source: "Open-Meteo";
  retrievedAt: string;
  sourceTimestamps: { airQuality: string | null; weather: string | null };
  status: "success" | "partial";
}

export async function fetchEnvironmentalHealth(lat: number, lng: number): Promise<EnvironmentalData> {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new Error("Coordenadas inválidas.");
  }

  const { data, error } = await supabase.functions.invoke<EnvironmentalData>("regional-environment", {
    body: {
      latitude: Math.round(lat * 100) / 100,
      longitude: Math.round(lng * 100) / 100,
    },
  });
  if (error) throw new Error("Não foi possível obter dados ambientais verificados.");
  if (!data || !data.retrievedAt || !data.sourceTimestamps) {
    throw new Error("Os dados ambientais não estão disponíveis neste momento.");
  }
  return data;
}
