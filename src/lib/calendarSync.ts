import { supabase } from '@/integrations/supabase/client';

export interface CalendarEventInput {
  summary: string;
  description?: string;
  startTime: string;
  endTime: string;
  timeZone?: string;
}

export async function syncConsultationToGoogleCalendar(input: CalendarEventInput) {
  const { data, error } = await supabase.functions.invoke('google-calendar-sync', {
    body: input,
  });
  if (error) throw error;
  return data as { ok: boolean; eventId?: string; htmlLink?: string };
}