import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { safeAuthNext, authCallbackMessage } from '@/lib/authPolicy';
import { toast } from 'sonner';
import { AlertTriangle, Loader2 } from '@/components/icons/lucide-compat';
import { Button } from '@/components/ui/button';

function callbackParams() {
  return new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`);
}

export function OAuthCallbackHandler({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [state, setState] = useState<'idle' | 'processing' | 'error'>(() => {
    const params = callbackParams();
    if (params.get('type') === 'recovery') return 'idle';
    return ['code', 'access_token', 'error', 'error_code'].some(key => params.has(key)) ? 'processing' : 'idle';
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [errorCode, setErrorCode] = useState('');

  useEffect(() => {
    const params = callbackParams();
    if (params.get('type') === 'recovery') return;
    const error = params.get('error') || params.get('error_code');
    if (error) {
      setState('error');
      const code = params.get('error_code') || error;
      setErrorCode(/^[a-z_0-9-]{1,80}$/.test(code) ? code : 'authorization_failed');
      setErrorMessage(authCallbackMessage(params));
      window.history.replaceState(null, '', window.location.pathname);
      return;
    }
    if (!params.has('code') && !params.has('access_token')) return;
    let cancelled = false;
    // The generated client owns token processing. Do not exchange a code twice.
    const complete = async () => {
      try {
        const deadline = Date.now() + 15000;
        while (!cancelled && Date.now() < deadline) {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (data.session) {
            const { error: profileError } = await supabase.rpc('ensure_current_user_profile');
            if (profileError) throw profileError;
            if (cancelled) return;
            const next = safeAuthNext(localStorage.getItem('pending_auth_next')) || '/auth';
            localStorage.removeItem('pending_auth_next');
            setState('idle');
            toast.success('Autenticação concluída');
            // Notify the router, not just browser history, so the intended page renders.
            navigate(next, { replace: true });
            return;
          }
          await new Promise(resolve => setTimeout(resolve, 300));
        }
        if (!cancelled) throw new Error('A sessão não foi criada. Tente entrar novamente; se usou email, confirme o link no mesmo navegador onde iniciou o registo.');
      } catch (error) {
        if (cancelled) return;
        setState('error');
        setErrorMessage(error instanceof Error ? error.message : 'Não foi possível concluir a autenticação. Tente novamente.');
        window.history.replaceState(null, '', window.location.pathname);
      }
    };
    void complete();
    return () => { cancelled = true; };
  }, [navigate]);

  if (state === 'processing') return (
    <div className="min-h-screen flex items-center justify-center bg-background" role="status">
      <div className="text-center space-y-4 p-8">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" aria-hidden="true" />
        <h2 className="text-lg font-bold">A concluir autenticação...</h2>
        <p>Aguarde enquanto preparamos a sua conta.</p>
      </div>
    </div>
  );
  if (state === 'error') return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md text-center space-y-4" role="alert">
        <AlertTriangle className="h-12 w-12 text-destructive mx-auto" aria-hidden="true" />
        <h2 className="text-xl font-bold">Não foi possível entrar</h2>
        <p className="text-sm text-muted-foreground">{errorMessage}</p>
        <p className="text-xs text-muted-foreground">{errorCode && `Código: ${errorCode}`}</p>
        <Button onClick={() => { setState('idle'); navigate('/auth', { replace: true }); }}>Tentar novamente</Button>
      </div>
    </div>
  );
  return <>{children}</>;
}
