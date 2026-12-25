import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import { offlineManager } from '@/services/offline/OfflineManager';
import { identifyUser, resetAnalytics } from '@/services/analytics';
import { trackGaEvent } from '@/lib/analytics';
import { authEventBlocksPage, isAllowedSocialProvider, requiresEmailConfirmation, safeAuthNext } from '@/lib/authPolicy';
import { logError, logInfo, logWarn, newRequestId } from '@/lib/logger';

import { logger } from '@/lib/logger';
type AppRole =
  | 'customer'
  | 'store_owner'
  | 'driver'
  | 'admin'
  | 'doctor'
  | 'clinic'
  | 'hospital'
  | 'lab'
  | 'pharmacy'
  | 'insurance'
  | 'veterinary'
  | 'country_manager'
  | 'provincial_manager'
  | 'regional_ceo'
  | 'regional_manager';

interface UserRole {
  role: AppRole;
  country_id?: string;
  province_id?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  userRoles: UserRole[];
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, referralCode?: string, countryId?: string, phone?: string, userType?: 'patient' | 'health_worker' | 'rider' | 'promoter') => Promise<{ error: Error | null; user: User | null; needsEmailConfirmation: boolean }>;
  signIn: (email: string, password: string, referralCode?: string) => Promise<{ error: Error | null; user: User | null }>;
  signInWithGoogle: (referralCode?: string, nextPath?: string | null) => Promise<{ error: Error | null }>;
  signInWithProvider: (provider: 'google', referralCode?: string, nextPath?: string | null) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  hasRole: (role: AppRole) => boolean;
  refreshRoles: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUserRoles = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role, country_id, province_id')
      .eq('user_id', userId);

    if (!error && data) {
      const rolesList = data.map((r: any) => ({ role: r.role as AppRole, country_id: r.country_id, province_id: r.province_id }));
      setUserRoles(rolesList);
      setRoles(rolesList.map(r => r.role));
    } else {
      setUserRoles([]);
      setRoles([]);
    }
  }, []);

  const refreshRoles = useCallback(async () => {
    if (user) await fetchUserRoles(user.id);
  }, [fetchUserRoles, user]);

  const applyReferralCode = useCallback(async (referralCode: string, referredId: string) => {
    const normalizedCode = referralCode?.trim();
    if (!normalizedCode || !referredId) return;

    // Poll for profile to be created by database trigger (max 5 seconds)
    let retries = 10;
    let referrerId: string | null = null;
    while (retries-- > 0) {
      await new Promise(r => setTimeout(r, 500));
      const { data: referrerProfile } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('referral_code', normalizedCode)
        .maybeSingle();
      if (referrerProfile?.user_id) { referrerId = referrerProfile.user_id; break; }
    }

    if (!referrerId || referrerId === referredId) return;

    const { data: existingReferral } = await supabase
      .from('user_referrals')
      .select('id')
      .eq('referred_id', referredId)
      .maybeSingle();

    if (existingReferral) return;

    const { error } = await supabase.from('user_referrals').insert({
      referrer_id: referrerId,
      referred_id: referredId,
      referral_code: normalizedCode,
      status: 'completed',
    });

    if (error) {
      logger.error('Erro a aplicar convite:', error);
    } else {
      logger.info('Convite aplicado com sucesso');
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    let roleRequest = 0;
    let loadedUserId: string | null = null;
    let blocking = false;

    const loadRoles = async (nextUser: User | null) => {
      const requestId = ++roleRequest;
      if (!nextUser) {
        if (mounted && requestId === roleRequest) {
          setRoles([]);
          setUserRoles([]);
        }
        return requestId === roleRequest;
      }

      const { error: profileError } = await supabase.rpc('ensure_current_user_profile');
      if (profileError) logError('auth', 'Não foi possível preparar o perfil', profileError, newRequestId('profile'));

      const { data, error } = await supabase
        .from('user_roles')
        .select('role, country_id, province_id')
        .eq('user_id', nextUser.id);

      if (!mounted || requestId !== roleRequest) return false;
      if (!error && data) {
        const rolesList = data.map((r: any) => ({ role: r.role as AppRole, country_id: r.country_id, province_id: r.province_id }));
        setUserRoles(rolesList);
        setRoles(rolesList.map(r => r.role));
      } else {
        setUserRoles([]);
        setRoles([]);
      }
      return true;
    };

    // Set up auth state listener FIRST, without awaiting backend calls in the callback.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;
        logInfo('auth', `Evento de sessão: ${_event}`, { hasSession: Boolean(session), userId: session?.user?.id });
        if (_event === 'TOKEN_REFRESHED') {
          logInfo('auth', 'Token renovado automaticamente');
        }
        setSession(session);
        setUser(session?.user ?? null);

        if (_event === 'SIGNED_IN' && session?.user) {
          const pendingRef = localStorage.getItem('pending_referral_code');
          if (pendingRef) {
            void applyReferralCode(pendingRef, session.user.id);
            localStorage.removeItem('pending_referral_code');
          }
        }

        if (_event === 'SIGNED_IN' || _event === 'SIGNED_OUT' || _event === 'USER_UPDATED') {
          const nextUserId = session?.user?.id ?? null;
          // A mesma conta a renovar a sessão atualiza os papéis em segundo plano, sem desmontar a página aberta.
          const isNewUser = authEventBlocksPage(_event, loadedUserId, nextUserId);
          loadedUserId = nextUserId;
          if (isNewUser) { blocking = true; setLoading(true); }
          // Run outside the Auth callback: authenticated requests need its session lock released.
          setTimeout(() => {
            void loadRoles(session?.user ?? null).then((latest) => {
              if (mounted && latest && blocking) { blocking = false; setLoading(false); }
            }).catch(() => { if (mounted && blocking) { blocking = false; setLoading(false); } });
          }, 0);
          if (_event === 'SIGNED_OUT') {
            void offlineManager.clearCache();
          }
          // Clear previous user's cache on new sign-in
          if (isNewUser && session?.user) {
            void offlineManager.clearUserCache(session.user.id);
            offlineManager.init();
            // Defer heavy offline caching to avoid blocking post-login UI
            const deferCache = () => offlineManager.cacheAll(session.user.id).catch((e) => { logger.warn('Failed to cache data offline', { error: e }); });
            if ('requestIdleCallback' in window) { (window as any).requestIdleCallback(deferCache); } else { setTimeout(deferCache, 3000); }
            // Analytics: identify user on sign-in
            identifyUser(session.user.id, {
              email: session.user.email,
              country_id: session.user.user_metadata?.country_id,
            }).catch((e) => { logger.warn('Analytics identify failed', { error: e }); });
          }
        }
      }
    );

    // THEN check for existing session
    (async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        loadedUserId = data.session?.user?.id ?? loadedUserId;

        await loadRoles(data.session?.user ?? null);

        // Cache offline data for returning users
        if (data.session?.user) {
          offlineManager.init();
          const deferCacheRestore = () => offlineManager.cacheAll(data.session.user.id).catch((e) => { logger.warn('Failed to cache data offline', { error: e }); });
          if ('requestIdleCallback' in window) { (window as any).requestIdleCallback(deferCacheRestore); } else { setTimeout(deferCacheRestore, 3000); }
        }
      } catch (err) {
        logError('auth', 'Falha ao carregar sessão inicial', err, newRequestId('sess'));
        // 401/refresh token inválido → limpar sessão para forçar novo login limpo
        const message = String((err as Error)?.message || '').toLowerCase();
        if (message.includes('refresh token') || message.includes('jwt') || message.includes('401')) {
          logWarn('auth', 'Sessão inválida — a terminar sessão local');
          try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* ignore */ }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string, referralCode?: string, countryId?: string, phone?: string, userType?: 'patient' | 'health_worker' | 'rider' | 'promoter') => {
    const redirectUrl = `${window.location.origin}/auth/callback`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
          country_id: countryId || '',
          phone: phone || null,
          user_type: userType || 'patient',
        }
      },
    });

    // Atualizar perfil com telefone + user_type imediatamente após signup
    if (!error && data.user && data.session) {
      try {
        await supabase.from('profiles').update({
          phone: phone || null,
          full_name: fullName,
          user_type: userType || 'patient',
        }).eq('user_id', data.user.id);
        // Persistir também na tabela user_types (RPC falhará graceful se não existir)
        if (userType && userType !== 'patient') {
          try {
            await (supabase as any).rpc('set_user_primary_type', {
              p_user_id: data.user.id,
              p_type: userType,
            });
          } catch (e) {
            // Fallback: insere diretamente
            await (supabase as any).from('user_types').upsert({
              user_id: data.user.id,
              user_type: userType,
              is_primary: true,
            });
          }
          // CORREÇÃO MW-16: Garantir que o papel seja salvo na tabela user_roles
          try {
            await (supabase as any).from('user_roles').upsert({
              user_id: data.user.id,
              role: userType as any,
              country_id: countryId || null,
            }, { onConflict: 'user_id,role' });
          } catch (e) {
            logger.warn('Failed to save user role to user_roles:', { error: e });
          }
        }
      } catch (e) {
        logger.warn('Profile update after signup failed (will retry later):', { error: e });
      }
      if (referralCode) {
        await applyReferralCode(referralCode, data.user.id);
      }
    }

    if (!error && data.user && !data.session && referralCode) {
      localStorage.setItem('pending_referral_code', referralCode);
    }
    return { error: error as Error | null, user: data.user as User | null, needsEmailConfirmation: !error && requiresEmailConfirmation(data.session) };
  };

  const signIn = async (email: string, password: string, referralCode?: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (!error && data.user) {
      const { error: profileError } = await supabase.rpc('ensure_current_user_profile');
      if (profileError) return { error: profileError as Error, user: data.user };
    }

    if (!error && data.user && referralCode) {
      await applyReferralCode(referralCode, data.user.id);
    }

    return { error: error as Error | null, user: data.user as User | null };
  };

  const signInWithProvider = async (
    provider: 'google',
    referralCode?: string,
    nextPath?: string | null
  ) => {
    if (!isAllowedSocialProvider(provider)) {
      return { error: new Error('Utilize Google ou email e palavra-passe.') };
    }
    if (referralCode) {
      localStorage.setItem('pending_referral_code', referralCode);
    }
    const safeNext = safeAuthNext(nextPath ?? null);
    if (safeNext) {
      localStorage.setItem('pending_auth_next', safeNext);
    } else {
      localStorage.removeItem('pending_auth_next');
    }
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth/callback`,
        ...(provider === 'google' ? { extraParams: { prompt: 'select_account' } } : {}),
      });
      if (result.error) {
        return { error: result.error instanceof Error ? result.error : new Error(String(result.error)) };
      }
      trackGaEvent('login', { method: provider });
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error ? e : new Error(String(e)) };
    }
  };

  const signInWithGoogle = (referralCode?: string, nextPath?: string | null) =>
    signInWithProvider('google', referralCode, nextPath);

  const signOut = async () => {
    // Analytics: reset identity on sign-out
    resetAnalytics().catch((e) => { logger.warn('Analytics reset failed', { error: e }); });
    await offlineManager.clearCache();
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRoles([]);
    setUserRoles([]);
  };

  const hasRole = useCallback((role: AppRole) => roles.includes(role), [roles]);

  return (
    <AuthContext.Provider value={{
      user, session, roles, userRoles, loading,
      signUp, signIn, signInWithGoogle, signInWithProvider, signOut, hasRole,
      refreshRoles,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
