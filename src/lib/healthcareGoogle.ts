import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
export async function healthcareGoogle<T=any>(body: object): Promise<T> {
  const {data,error}=await supabase.functions.invoke('healthcare-places',{body});
  if(error){let message=error.message;if(error instanceof FunctionsHttpError){try{message=(await error.context.json()).error||message;}catch{}}throw new Error(message);}
  return data as T;
}
