import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Globe, Key, CreditCard, MapPin, Lock, BellRing, Palette, ChevronRight, ShieldCheck,
  Smartphone, QrCode, Loader2, AlertTriangle, CheckCircle2,
} from '@/components/icons/lucide-compat';
import { LowDataToggle } from "@/components/profile/LowDataToggle";
import { LanguageSelector } from "@/components/layout/LanguageSelector";
import { useCountry } from "@/contexts/CountryContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { logger } from '@/lib/logger';
import { containerVariants, itemVariants } from './constants';

export function SecurityTab() {
  const navigate = useNavigate();
  const { t } = useCountry();
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('admin');
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaLoading, setMfaLoading] = useState(false);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaQrCode, setMfaQrCode] = useState<string | null>(null);
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const [mfaCode, setMfaCode] = useState('');

  // Load MFA status on mount
  useEffect(() => {
    if (user) {
      checkMfaStatus();
    }
  }, [user]);

  const checkMfaStatus = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      setMfaEnabled((data?.totp ?? []).some((factor) => factor.status === 'verified'));
    } catch (err) {
      logger.warn('Failed to check MFA status:', { error: err });
    }
  };

  const enableMfa = async () => {
    if (!user) return;
    setMfaLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'MedWallet',
      });
      if (error) throw error;
      if (data?.totp?.secret) {
        setMfaFactorId(data.id);
        setMfaSecret(data.totp.secret);
        setMfaQrCode(data.totp.qr_code);
        setShowMfaSetup(true);
      }
    } catch (err) {
      logger.error('Failed to generate MFA secret:', { error: err });
      toast.error(t('security.mfa_setup_failed') ?? 'Failed to set up MFA. Please try again.');
    } finally {
      setMfaLoading(false);
    }
  };

  const confirmMfa = async () => {
    if (!user || !mfaFactorId || !mfaCode || mfaCode.length !== 6) {
      toast.error(t('security.invalid_code') ?? 'Please enter a valid 6-digit code.');
      return;
    }
    setMfaLoading(true);
    try {
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: mfaFactorId,
      });
      if (challengeError) throw challengeError;
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: mfaFactorId,
        challengeId: challenge.id,
        code: mfaCode,
      });
      if (verifyError) throw verifyError;
      setMfaEnabled(true);
      setShowMfaSetup(false);
      setMfaSecret(null);
      setMfaQrCode(null);
      setMfaFactorId(null);
      setMfaCode('');
      toast.success(t('security.mfa_enabled') ?? 'MFA enabled successfully!');
    } catch (err) {
      logger.error('Failed to verify MFA code:', { error: err });
      toast.error(t('security.invalid_code') ?? 'Invalid code. Please try again.');
    } finally {
      setMfaLoading(false);
    }
  };

  const disableMfa = async () => {
    if (!user) return;
    if (!confirm(t('security.mfa_disable_confirm') ?? 'Are you sure you want to disable MFA? This will make your account less secure.')) return;
    setMfaLoading(true);
    try {
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) throw listError;
      const verifiedFactor = (data?.totp ?? []).find((factor) => factor.status === 'verified');
      if (!verifiedFactor) throw new Error('MFA factor not found');
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({
        factorId: verifiedFactor.id,
      });
      if (unenrollError) throw unenrollError;
      setMfaEnabled(false);
      toast.success(t('security.mfa_disabled') ?? 'MFA disabled.');
    } catch (err) {
      logger.error('Failed to disable MFA:', { error: err });
      toast.error(t('security.mfa_disable_failed') ?? 'Failed to disable MFA. Please try again.');
    } finally {
      setMfaLoading(false);
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="mt-4 space-y-4"
    >
      {/* Language & Region */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <div className="px-4 pt-3 pb-2">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <h4 className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">
              {t("settings.language_region")}
            </h4>
          </div>
        </div>
        <LanguageSelector />
      </motion.div>

      {/* Data Saver */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border p-4"
      >
        <LowDataToggle />
      </motion.div>

      {/* MFA for Admins */}
      {isAdmin && (
        <motion.section
          variants={itemVariants}
          className="bg-card rounded-xl border border-border overflow-hidden"
          aria-labelledby="mfa-heading"
        >
          <div className="px-4 py-3 border-b border-border">
            <h3 id="mfa-heading" className="text-xs font-black uppercase tracking-widest text-muted-foreground/60 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              {t('security.mfa_title') ?? 'Two-Factor Authentication (Admin)'}
            </h3>
          </div>
          <div className="p-4 space-y-4">
            {!mfaEnabled && !showMfaSetup ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                      <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-semibold text-amber-800">{t('security.mfa_not_enabled') ?? 'MFA not enabled'}</p>
                      <p className="text-sm text-amber-700">{t('security.mfa_admin_required') ?? 'Required for admin accounts to protect sensitive data.'}</p>
                    </div>
                  </div>
                  <Button
                    onClick={enableMfa}
                    disabled={mfaLoading}
                    className="min-h-[44px] gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    {mfaLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t('common.loading') ?? 'Setting up...'}
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        {t('security.enable_mfa') ?? 'Enable MFA'}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : showMfaSetup && mfaSecret ? (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="font-semibold text-blue-800 mb-2">{t('security.mfa_setup_title') ?? 'Scan QR code with authenticator app'}</p>
                  <p className="text-sm text-blue-700 mb-4">{t('security.mfa_setup_desc') ?? 'Use Google Authenticator, Authy, or 1Password to scan this code.'}</p>
                  <div className="flex justify-center">
                    <img
                      src={mfaQrCode ?? `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>')}`}
                      alt={t('security.mfa_qr_alt') ?? 'MFA QR Code'}
                      className="rounded-lg bg-white p-2 border"
                    />
                  </div>
                  <p className="text-xs text-blue-600 mt-2 font-mono break-all">{mfaSecret}</p>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">{t('security.enter_code') ?? 'Enter 6-digit code from app'}</label>
                  <input
                    type="text"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    maxLength={6}
                    placeholder="000000"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-center tracking-widest text-lg"
                    autoComplete="one-time-code"
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={confirmMfa}
                      disabled={mfaLoading || mfaCode.length !== 6}
                      className="flex-1 min-h-[44px] gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      {mfaLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {t('common.verifying') ?? 'Verifying...'}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          {t('security.confirm') ?? 'Confirm'}
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => { setShowMfaSetup(false); setMfaSecret(null); setMfaCode(''); }}
                      disabled={mfaLoading}
                      className="flex-1 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
                    >
                      {t('common.cancel') ?? 'Cancel'}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                      <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-semibold text-emerald-800">{t('security.mfa_enabled') ?? 'MFA enabled'}</p>
                      <p className="text-sm text-emerald-700">{t('security.mfa_enabled_desc') ?? 'Your admin account is protected with two-factor authentication.'}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={disableMfa}
                    disabled={mfaLoading}
                    className="text-destructive hover:bg-destructive/10 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2"
                  >
                    {t('security.disable_mfa') ?? 'Disable MFA'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* Change Password */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <button
          onClick={() => toast.info(t("profilehub.password_soon"))}
          className="w-full flex items-center gap-3 p-4 min-h-[64px] hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        >
          <div className="h-11 w-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <Key className="h-5 w-5 text-amber-500" aria-hidden="true" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">{t("profilehub.change_password")}</p>
            <p className="text-[11px] text-muted-foreground">
              {t("profilehub.change_password_desc")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Payment Settings */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <button
          onClick={() => navigate("/wallet")}
          className="w-full flex items-center gap-3 p-4 min-h-[64px] hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        >
          <div className="h-11 w-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <CreditCard className="h-5 w-5 text-emerald-500" aria-hidden="true" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">{t("profilehub.payment_settings")}</p>
            <p className="text-[11px] text-muted-foreground">
              {t("profilehub.payment_settings_desc")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Addresses */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <button
          onClick={() => navigate("/addresses")}
          className="w-full flex items-center gap-3 p-4 min-h-[64px] hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        >
          <div className="h-11 w-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
            <MapPin className="h-5 w-5 text-rose-500" aria-hidden="true" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">{t("profilehub.addresses")}</p>
            <p className="text-[11px] text-muted-foreground">
              {t("profilehub.addresses_desc")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Privacy & Security */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <button
          onClick={() => navigate("/legal")}
          className="w-full flex items-center gap-3 p-4 min-h-[64px] hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        >
          <div className="h-11 w-11 rounded-xl bg-slate-500/10 border border-slate-500/20 flex items-center justify-center">
            <Lock className="h-5 w-5 text-slate-500" aria-hidden="true" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">{t("profilehub.privacy")}</p>
            <p className="text-[11px] text-muted-foreground">
              {t("profilehub.privacy_desc")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Notifications placeholder */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <button
          onClick={() => toast.info(t("profilehub.notifications_soon"))}
          className="w-full flex items-center gap-3 p-4 min-h-[64px] hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        >
          <div className="h-11 w-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
            <BellRing className="h-5 w-5 text-blue-500" aria-hidden="true" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">{t("profilehub.notifications")}</p>
            <p className="text-[11px] text-muted-foreground">
              {t("profilehub.notifications_desc")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Theme placeholder */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <button
          onClick={() => toast.info(t("profilehub.theme_soon"))}
          className="w-full flex items-center gap-3 p-4 min-h-[64px] hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        >
          <div className="h-11 w-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
            <Palette className="h-5 w-5 text-purple-500" aria-hidden="true" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">{t("profilehub.theme")}</p>
            <p className="text-[11px] text-muted-foreground">{t("profilehub.theme_desc")}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Trust footer in security tab — verified claims only */}
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl border border-border p-4 space-y-2"
      >
        {/* Disclaimer banner */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 mb-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-amber-800 uppercase tracking-tighter">{t('security.claims_disclaimer_title')}</p>
            <p className="text-[10px] text-amber-700">{t('security.claims_disclaimer_desc')}</p>
          </div>
        </div>

        {/* Encryption claim — qualified as planned */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="font-semibold">{t("settings.trust_encrypted")}</span>
          <span className="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded uppercase">em desenvolvimento</span>
        </div>
        <p className="text-[10px] text-muted-foreground pl-5">
          {t("settings.trust_encrypted_desc")}
        </p>

        {/* MISAU claim — qualified as planned */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
          <ShieldCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="font-semibold">{t("settings.trust_misau_registered")}</span>
          <span className="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded uppercase">em desenvolvimento</span>
        </div>
        <p className="text-[10px] text-muted-foreground pl-5">
          {t("settings.trust_misau_desc")}
        </p>
      </motion.div>
    </motion.div>
  );
}