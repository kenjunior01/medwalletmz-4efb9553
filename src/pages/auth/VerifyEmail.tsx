/**
 * VerifyEmail — Página de confirmação de email e reenvio de link.
 *
 * O utilizador chega aqui depois de se registar e receber o link de
 * confirmação do Supabase. Pode:
 *  1. Clicar no link do email (o Supabase troca automaticamente o token
 *     pela sessão via detectSessionInUrl)
 *  2. Pedir para reenviar o link de confirmação se não recebeu
 *
 * Rotas:
 *   /auth/verify-email?token_hash=...&type=email  (link do Supabase)
 *   /auth/verify-email                             (página manual para reenviar)
 */

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useCountry } from '@/contexts/CountryContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, Loader2, AlertTriangle, CheckCircle2, ArrowLeft, RefreshCw } from '@/components/icons/lucide-compat';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { safeAuthNext } from '@/lib/authPolicy';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, country } = useCountry();
  const { signIn, loading: authLoading } = useAuth();

  const [email, setEmail] = useState(() => searchParams.get('email') ?? '');
  // O formulário só dá lugar aos botões depois de um envio, não a cada letra escrita.
  const [sent, setSent] = useState(() => Boolean(searchParams.get('email')));
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const next = safeAuthNext(searchParams.get('next')) || '/';
  const resendLabel = t('auth.resend_email', { defaultValue: 'Reenviar link' });

  // Se vier com token_hash do Supabase, tentar confirmar automaticamente
  useEffect(() => {
    if (tokenHash && type === 'email') {
      const confirmEmail = async () => {
        try {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'email',
          });
          if (error) {
            setError(error.message);
            logger.error('Email verification failed:', error);
          } else {
            setVerified(true);
            toast.success('Email confirmado com sucesso!');
            // Pequeno atraso para o utilizador ver a mensagem de sucesso
            setTimeout(() => {
              navigate(next);
            }, 1500);
          }
        } catch (err) {
          setError('Erro ao confirmar email. Tente novamente.');
          logger.error('Email verification exception:', err);
        }
      };
      confirmEmail();
    }
  }, [tokenHash, type, next, navigate]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Por favor, insira o seu email.');
      return;
    }
    setResending(true);
    setError(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
        },
      });
      if (error) {
        setError(error.message);
        logger.error('Resend email failed:', error);
      } else {
        setSent(true);
        toast.success('Link de confirmação reenviado. Verifique a sua caixa de entrada e spam.');
      }
    } catch (err) {
      setError('Erro ao reenviar link. Tente novamente.');
      logger.error('Resend email exception:', err);
    } finally {
      setResending(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Por favor, insira o seu email.');
      return;
    }
    // Redireciona para o login com o email preenchido
    const params = new URLSearchParams();
    params.set('email', email.trim());
    params.set('tab', 'login');
    navigate(`/auth?${params.toString()}`);
  };

  if (verified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">{t('auth.email_confirmed', { defaultValue: 'Email confirmado!' })}</h2>
            <p className="text-sm text-muted-foreground">
              {t('auth.email_confirmed_desc', { defaultValue: 'O seu email foi confirmado com sucesso. Redirecionando...' })}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              onClick={() => navigate(next)}
              className="w-full"
            >
              {t('auth.go_to_app', { defaultValue: 'Ir para a app' })}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full">
        <div className="flex justify-between items-center mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/auth')}
            aria-label="Voltar"
            className="rounded-xl bg-white/50 dark:bg-card/50 backdrop-blur-md hover:bg-white/70 dark:hover:bg-card/70 transition-all shadow-sm min-h-[44px] min-w-[44px]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
          <div className="flex items-center gap-2 bg-white/50 dark:bg-card/50 backdrop-blur-md px-4 py-2 rounded-2xl shadow-sm min-h-[44px]">
            <Mail className="h-4 w-4 text-secondary" aria-hidden="true" />
            <span className="text-[10px] font-black uppercase tracking-wider">{country?.name || 'MedWallet'}</span>
          </div>
        </div>

        <div className="bg-white/40 dark:bg-card/40 backdrop-blur-xl rounded-[2rem] p-6 sm:p-8 shadow-sm border border-white/20">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-sm text-destructive">
              {error}
            </div>
          )}

          <h1 className="text-2xl font-black mb-1">{t('auth.verify_email_title', { defaultValue: 'Confirmar email' })}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {t('auth.verify_email_desc', { defaultValue: 'Verifique a sua caixa de entrada e clique no link de confirmação que enviámos para:' })}
            <span className="font-medium break-all">{email || '—'}</span>
          </p>

          {!sent && (
            <form onSubmit={handleResend} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="resend-email" className="font-black text-[10px] uppercase tracking-widest text-primary/60 ml-2">
                  {t('auth.enter_email', { defaultValue: 'Seu email' })}
                </Label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="resend-email"
                    type="email"
                    autoComplete="email"
                    placeholder={country?.id === 'BR' ? 'exemplo@medwallet.com.br' : 'exemplo@medwallet.co.mz'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-12 h-12 rounded-xl border-2 border-slate-100 focus:border-primary/30 transition-all bg-white shadow-sm font-medium"
                  />
                </div>
                {error && <p className="text-[10px] text-destructive font-black ml-2 uppercase">{error}</p>}
              </div>
              <Button
                type="submit"
                className="w-full h-12 rounded-xl font-black shadow-sm bg-primary hover:bg-primary/90 transition-all"
                disabled={resending || !email.trim()}
              >
                {resending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  t('auth.resend_email', { defaultValue: 'Reenviar link de confirmação' })
                )}
              </Button>
            </form>
          )}

          {sent && !verified && (
            <div className="text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                {t('auth.check_inbox', { defaultValue: 'Não recebeu o email?' })}
              </p>
              <Button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="w-full h-12 rounded-xl font-black shadow-sm bg-primary hover:bg-primary/90 transition-all"
              >
                {resending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <RefreshCw className="h-5 w-5 mr-2" />
                    {resendLabel}
                  </>
                )}
              </Button>
              <div className="pt-4 border-t border-border/50">
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-3">
                  {t('auth.already_confirmed', { defaultValue: 'Já confirmou o email?' })}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 rounded-xl font-black text-primary border-primary/20 hover:bg-primary/5"
                  onClick={handleSignIn}
                >
                  {t('auth.sign_in_now', { defaultValue: 'Entrar agora' })}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full mt-2"
                  onClick={() => setSent(false)}
                >
                  Usar outro email
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
