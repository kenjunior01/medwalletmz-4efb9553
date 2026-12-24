import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
export class GoogleSignInRequiredError extends Error {
  constructor() {
    super('Entre na sua conta para consultar informação Google.');
    this.name = 'GoogleSignInRequiredError';
  }
}
export async function healthcareGoogle<T=any>(body: object): Promise<T> {
  // Do not send the public project key as if it were a user's session.
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session?.user) throw new GoogleSignInRequiredError();
  const {data,error}=await supabase.functions.invoke('healthcare-places',{body});
  if(error){let message=error.message;if(error instanceof FunctionsHttpError){if(error.context.status===401)throw new GoogleSignInRequiredError();try{message=(await error.context.json()).error||message;}catch{}}throw new Error(message);}
  return data as T;
}
