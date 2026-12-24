import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { ShopifyCartProvider } from "@/contexts/ShopifyCartContext";
import { CountryProvider, useCountry } from "@/contexts/CountryContext";
import { ProvinceProvider } from "@/themes";
import { LocationProvider } from "@/contexts/LocationContext";
import { DataSaverProvider } from "@/contexts/DataSaverContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoadingScreen } from "@/components/layout/LoadingScreen";
import { OAuthCallbackHandler } from "@/components/auth/OAuthCallbackHandler";
import { PWAUpdateToast } from "@/components/pwa/PWAInstallBanner";
import { OfflineIndicator } from "@/components/offline";
const SupabaseConfigBanner = import.meta.env.DEV
  ? lazy(() => import('@/components/SupabaseConfigBanner').then(m => ({ default: m.SupabaseConfigBanner })))
  : () => null;
const DeepLinkHandler = lazy(() => import("@/components/growth/DeepLinkHandler").then(m => ({ default: m.DeepLinkHandler })));
// =========================================================================
// CODE-SPLITTING COM React.lazy
// =========================================================================
// Antes: 100+ páginas importadas estaticamente = bundle único de 3.7 MB
// Agora: cada página é um chunk separado carregado on-demand.
// Isto reduz o bundle inicial de ~3.7 MB para ~600 KB (gzip ~180 KB),
// melhorando drasticamente o tempo de carregamento em 3G/4G MZ.
// =========================================================================

// ---- Páginas (lazy-loaded) ----
const Home = lazy(() => import("./pages/Home"));
const Landing = lazy(() => import("./pages/Landing"));
const UkPlans = lazy(() => import("./pages/uk/UkPlans"));
const UkSubscriptions = lazy(() => import("./pages/uk/UkSubscriptions"));
const UkHome = lazy(() => import("./pages/uk/UkHome"));
const UkInstitutions = lazy(() => import("./pages/uk/UkInstitutions"));
const Auth = lazy(() => import("./pages/Auth"));
const RegistrationWizard = lazy(() => import("./pages/RegistrationWizard"));
const NotFound = lazy(() => import("./pages/NotFound"));

// A app abre diretamente na raiz — sem landing page intermédia.
// Mostra Home genérica; UkHome apenas se o utilizador selecionar explicitamente GB.
function AppHome() {
  const { country, hasExplicitSelection } = useCountry();
  // Only show UkHome if user explicitly selected GB
  return hasExplicitSelection && country?.id === 'GB' ? <UkHome /> : <Home />;
}

// ---- Páginas principais (lazy-loaded) ----
const Pharmacy = lazy(() => import("./pages/Pharmacy"));
const Cart = lazy(() => import("./pages/Cart"));
const Orders = lazy(() => import("./pages/Orders"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Profile = lazy(() => import("./pages/Profile"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const StoreDetail = lazy(() => import("./pages/StoreDetail"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Addresses = lazy(() => import("./pages/Addresses"));
const Help = lazy(() => import("./pages/Help"));
const Rewards = lazy(() => import("./pages/Rewards"));
const Vouchers = lazy(() => import("./pages/Vouchers"));
const Savings = lazy(() => import("./pages/Savings"));
const OrderTracking = lazy(() => import("./pages/OrderTracking"));
const Settings = lazy(() => import("./pages/Settings"));
const AiAssistant = lazy(() => import("./pages/AiAssistant"));

// ---- Admin Pages ----
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminStores = lazy(() => import("./pages/admin/AdminStores"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminCoupons = lazy(() => import("./pages/admin/AdminCoupons"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminDrivers = lazy(() => import("./pages/admin/AdminDrivers"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminChangePassword = lazy(() => import("./pages/admin/AdminChangePassword"));

// ---- Store Owner Pages ----
const StoreOwnerDashboard = lazy(() => import("./pages/store/StoreOwnerDashboard"));
const StoreHome = lazy(() => import("./pages/store/StoreHome"));
const StoreProducts = lazy(() => import("./pages/store/StoreProducts"));
const StoreOrders = lazy(() => import("./pages/store/StoreOrders"));
const StoreSettings = lazy(() => import("./pages/store/StoreSettings"));
const StoreReports = lazy(() => import("./pages/store/StoreReports"));

// ---- Driver Pages ----
const DriverDashboard = lazy(() => import("./pages/driver/DriverDashboard"));
const DriverHistory = lazy(() => import("./pages/driver/DriverHistory"));
const RiderMode = lazy(() => import("./pages/driver/RiderMode"));
const ActiveTrip = lazy(() => import("./pages/driver/ActiveTrip"));
const RiderTrips = lazy(() => import("./pages/driver/RiderTrips"));
const RiderEarnings = lazy(() => import("./pages/driver/RiderEarnings"));

// ---- Health Pages ----
const Doctors = lazy(() => import("./pages/health/Doctors"));
const BookConsultation = lazy(() => import("./pages/health/BookConsultation"));
const MyConsultations = lazy(() => import("./pages/health/MyConsultations"));
const ConsultationChat = lazy(() => import("./pages/health/ConsultationChat"));
const HealthProfile = lazy(() => import("./pages/health/HealthProfile"));
const DoctorDashboard = lazy(() => import("./pages/doctor/DoctorDashboard"));
const DoctorPatients = lazy(() => import("./pages/doctor/DoctorPatients"));
const CreatePrescription = lazy(() => import("./pages/doctor/CreatePrescription"));
const DoctorAvailability = lazy(() => import("./pages/doctor/DoctorAvailability"));
const DoctorProfile = lazy(() => import("./pages/doctor/DoctorProfile"));
const PharmacyProfile = lazy(() => import("./pages/store/PharmacyProfile"));
const InstitutionProfile = lazy(() => import("./pages/clinic/InstitutionProfile"));
const MyPrescriptions = lazy(() => import("./pages/health/MyPrescriptions"));
const PrescriptionDetail = lazy(() => import("./pages/health/PrescriptionDetail"));
const VerifyPrescription = lazy(() => import("./pages/health/VerifyPrescription"));
const HealthJournal = lazy(() => import("./pages/health/HealthJournal"));
const VisionScanner = lazy(() => import("./pages/health/VisionScanner"));
const FamilyHub = lazy(() => import("./pages/health/FamilyHub"));
const VoiceJournal = lazy(() => import("./pages/health/VoiceJournal"));
const MapsPremium = lazy(() => import("./pages/health/MapsPremium"));
const SupportCircles = lazy(() => import("./pages/health/SupportCircles"));
const HealthRidersNetwork = lazy(() => import("./pages/health/HealthRidersNetwork"));
const PatientDeliveries = lazy(() => import("./pages/health/PatientDeliveries"));
const MedsTracker = lazy(() => import("./pages/health/MedsTracker"));
const HealthScore = lazy(() => import("./pages/health/HealthScore"));
const MedsCompare = lazy(() => import("./pages/health/MedsCompare"));
const HealthTimeline = lazy(() => import("./pages/health/HealthTimeline"));
const MedsAvailability = lazy(() => import("./pages/health/MedsAvailability"));
const HealthWorkerMarketplace = lazy(() => import("./pages/health/HealthWorkerMarketplace"));
const HealthWorkerProfile = lazy(() => import("./pages/health/HealthWorkerProfile"));
const HealthPlans = lazy(() => import("./pages/health/HealthPlans"));
const Subscribe = lazy(() => import("./pages/subscribe/Subscribe"));
const SubscribePlans = lazy(() => import("./pages/subscribe/SubscribePlans"));
const MySubscriptions = lazy(() => import("./pages/MySubscriptions"));
const ClinicDashboard = lazy(() => import("./pages/clinic/ClinicDashboard"));
const AdminSubscriptions = lazy(() => import("./pages/admin/AdminSubscriptions"));
const AdminSubscriptionPlans = lazy(() => import("./pages/admin/AdminSubscriptionPlans"));
const AdminPaymentAccounts = lazy(() => import("./pages/admin/AdminPaymentAccounts"));
const PaymentSettings = lazy(() => import("./pages/PaymentSettings"));
const Triage = lazy(() => import("./pages/health/Triage"));
const MedicalRecords = lazy(() => import("./pages/health/MedicalRecords"));
const Exams = lazy(() => import("./pages/health/Exams"));
const HealthEducation = lazy(() => import("./pages/health/HealthEducation"));
const Partners = lazy(() => import("./pages/Partners"));
const VideoConsultation = lazy(() => import("./pages/health/VideoConsultation"));
const ConsultationRoom = lazy(() => import("./pages/health/ConsultationRoom"));
const VideoSessions = lazy(() => import("./pages/health/VideoSessions"));
const Referrals = lazy(() => import("./pages/Referrals"));
const Wallet = lazy(() => import("./pages/Wallet"));
const Legal = lazy(() => import("./pages/Legal"));
const AdminWallets = lazy(() => import("./pages/admin/AdminWallets"));
const AdminCommissions = lazy(() => import("./pages/admin/AdminCommissions"));
const AdminPlatformSettings = lazy(() => import("./pages/admin/AdminPlatformSettings"));
const AdminReferrals = lazy(() => import("./pages/admin/AdminReferrals"));
const AdminTransactions = lazy(() => import("./pages/admin/AdminTransactions"));
const AdminImport = lazy(() => import("./pages/admin/AdminImport"));
const AdminCuration = lazy(() => import("./pages/admin/AdminCuration"));
const AdminInstitutions = lazy(() => import("./pages/admin/AdminInstitutions"));
const AdminMzImporter = lazy(() => import("./pages/admin/AdminMzImporter"));
const GlobalMetrics = lazy(() => import("./pages/admin/GlobalMetrics"));
const GlobalCommandCenter = lazy(() => import("./pages/admin/GlobalCommandCenter"));
const OpsCenter = lazy(() => import("./pages/admin/OpsCenter")); // F45 — Torre de Controlo Global
const FinancialDashboard = lazy(() => import("./pages/admin/FinancialDashboard"));
const CountrySettings = lazy(() => import("./pages/admin/CountrySettings"));
const CountryDashboard = lazy(() => import("./pages/admin/CountryDashboard"));
const RegionalOnboarding = lazy(() => import("./pages/admin/RegionalOnboarding"));
const RegionalManagerDashboard = lazy(() => import("./pages/admin/RegionalManagerDashboard"));
const RegionalCEODashboard = lazy(() => import("./pages/admin/RegionalCEODashboard"));
const RegionalContentCMS = lazy(() => import("./pages/admin/RegionalContentCMS"));
const GlobalRanking = lazy(() => import("./pages/admin/GlobalRanking"));
const CountryOnboardingWizard = lazy(() => import("./pages/admin/CountryOnboarding"));
const AdminVerificationWorkflow = lazy(() => import("./pages/admin/AdminVerificationWorkflow"));
const RegionalMetrics = lazy(() => import("./pages/admin/RegionalMetricsDashboard"));
const ComplianceCommandCenter = lazy(() => import("./pages/admin/ComplianceCommandCenter"));
const PartnerVerification = lazy(() => import("./pages/admin/PartnerVerification"));
const DocumentVault = lazy(() => import("./pages/admin/DocumentVault"));
const AuditTrail = lazy(() => import("./pages/admin/AuditTrail"));
const MicroInsurance = lazy(() => import("./pages/admin/MicroInsurance"));
const RegulatoryFrameworks = lazy(() => import("./pages/admin/RegulatoryFrameworks"));
const MeddyCopilot = lazy(() => import("./pages/admin/MeddyCopilot"));
const IndiaInstitutionsPage = lazy(() => import("./pages/admin/IndiaInstitutionsPage"));
const ApeDashboard = lazy(() => import("./pages/admin/ApeDashboard"));
const TbDotPage = lazy(() => import("./pages/admin/TbDotPage"));
const ArtAdherencePage = lazy(() => import("./pages/admin/ArtAdherencePage"));
const MalariaWorkflowPage = lazy(() => import("./pages/admin/MalariaWorkflowPage"));
const MaternalHealthPage = lazy(() => import("./pages/admin/MaternalHealthPage"));
const GoogleCloudHub = lazy(() => import("./pages/admin/GoogleCloudHub"));
const AdminBootstrap = lazy(() => import("./pages/AdminBootstrap"));
const SuggestPlace = lazy(() => import("./pages/SuggestPlace"));
const Veterinary = lazy(() => import("./pages/health/Veterinary"));
const AdminInsurance = lazy(() => import("./pages/admin/AdminInsurance"));
const Insurance = lazy(() => import("./pages/insurance/Insurance"));
const InsuranceDetail = lazy(() => import("./pages/insurance/InsuranceDetail"));
const InsuranceDashboard = lazy(() => import("./pages/insurance/InsuranceDashboard"));
// ---- Suite Regional (páginas provinciais reais — resgatadas) ----
const ProvinceOpsDashboard = lazy(() => import("./pages/regional/RegionalManagerDashboard"));
const ProvinceFacilities = lazy(() => import("./pages/regional/RegionalFacilities"));
const ProvinceOrders = lazy(() => import("./pages/regional/RegionalOrders"));
const ProvinceRiders = lazy(() => import("./pages/regional/RegionalRiders"));
const ProvinceUsers = lazy(() => import("./pages/regional/RegionalUsers"));
const ProvinceAnalytics = lazy(() => import("./pages/regional/RegionalAnalytics"));
const ProvinceTeam = lazy(() => import("./pages/regional/RegionalTeam"));
const ProvinceEarnings = lazy(() => import("./pages/regional/RegionalEarnings"));
const ProvinceSettings = lazy(() => import("./pages/regional/RegionalSettings"));
const Ads = lazy(() => import("./pages/ads/Ads"));
const AdForm = lazy(() => import("./pages/ads/AdForm"));
const MyAds = lazy(() => import("./pages/ads/MyAds"));
const Facilities = lazy(() => import("./pages/health/Facilities"));
const FacilityExplorer = lazy(() => import("./pages/health/FacilityExplorer"));
const FacilityDetail = lazy(() => import("./pages/health/FacilityDetail"));
const RegionalDirectory = lazy(() => import("./pages/health/RegionalDirectory"));
const NearbyHealth = lazy(() => import("./pages/health/NearbyHealth"));
const LegalDocs = lazy(() => import("./pages/LegalDocs"));
const LabDetail = lazy(() => import("./pages/health/LabDetail"));
const MyLabOrders = lazy(() => import("./pages/health/MyLabOrders"));
const AdminAds = lazy(() => import("./pages/admin/AdminAds"));
const AdminLabs = lazy(() => import("./pages/admin/AdminLabs"));
const AdminClinics = lazy(() => import("./pages/admin/AdminClinics"));
const LabDashboard = lazy(() => import("./pages/lab/LabDashboard"));
const BloodHub = lazy(() => import("./pages/blood/BloodHub"));
const BloodDonorRegister = lazy(() => import("./pages/blood/BloodDonorRegister"));
const BloodRequestForm = lazy(() => import("./pages/blood/BloodRequestForm"));
const Solidarity = lazy(() => import("./pages/Solidarity"));
const MzPricingPlans = lazy(() => import("./pages/MzPricingPlans"));
const NotificationCenter = lazy(() => import("./pages/NotificationCenter"));
const MzB2BPlans = lazy(() => import("./pages/MzB2BPlans"));
const MonetizationHub = lazy(() => import("./pages/MonetizationHub"));
const AdminMonetization = lazy(() => import("./pages/admin/AdminMonetization"));
const HealthEducationHub = lazy(() => import("./pages/health/edu/HealthEducationHub"));
const PublicImpactDashboard = lazy(() => import("./pages/PublicImpactDashboard"));
const ApeNetwork = lazy(() => import("./pages/ApeNetwork"));
const Ranking = lazy(() => import("./pages/Ranking"));
const AdminMpesaConfirmations = lazy(() => import("./pages/admin/AdminMpesaConfirmations"));
const AssignCountryManager = lazy(() => import("./pages/admin/AssignCountryManager"));
const ManageCountryPermissions = lazy(() => import("./pages/admin/ManageCountryPermissions"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ChangePassword = lazy(() => import("./pages/auth/ChangePassword"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const GooglePlacesImport = lazy(() => import("./pages/admin/GooglePlacesImport"));
const Favorites = lazy(() => import("./pages/Favorites"));

// ---- Loja Global (Shopify Storefront — dropshipping EUA/Canadá) ----
const ShopifyStore = lazy(() => import("./pages/shopify/ShopifyStore"));
const ShopifyProductPage = lazy(() => import("./pages/shopify/ShopifyProductPage"));
const ShopifyCartPage = lazy(() => import("./pages/shopify/ShopifyCartPage"));
const ShopifySettings = lazy(() => import("./pages/shopify/ShopifySettings"));
const Withdraw = lazy(() => import("./pages/Withdraw"));
const CancelAppointment = lazy(() => import("./pages/health/CancelAppointment"));
const ProtectedRoute = lazy(() => import("./components/auth/ProtectedRoute"));
const CampaignLinks = lazy(() => import("./pages/admin/CampaignLinks"));

// ---- Manager Pages (páginas EXCLUSIVAS do gestor regional) ----
const ManagerHome = lazy(() => import("./pages/manager/ManagerHome"));
const ManagerUsers = lazy(() => import("./pages/manager/ManagerUsers"));
const ManagerLogin = lazy(() => import("./pages/manager/ManagerLogin"));

// ---- Registration type selector ----
const ProfessionalTypeSelector = lazy(() => import("./pages/register/ProfessionalTypeSelector"));

// ---- Branding & perfis (F12 — Centro de Controlo de Gestores) ----
const CountryBranding = lazy(() => import("./pages/admin/CountryBranding"));
const AdminRolesMatrix = lazy(() => import("./pages/admin/AdminRolesMatrix"));
const AssignProvincialManager = lazy(() => import("./pages/admin/AssignRegionalManager"));
const ManageProvincialPermissions = lazy(() => import("./pages/admin/ManageRegionalPermissions"));

// =========================================================================
// QueryClient com cache optimizado
// =========================================================================
// Antes: `new QueryClient()` sem defaults = sempre refetch, sem cache útil
// Agora:
//   - staleTime 60s: dados frescos por 1 min (evita refetch em navegação)
//   - gcTime 5 min: cache mantido 5 min após desmontar (reutilização rápida)
//   - retry 2 com backoff exponencial
//   - refetchOnWindowFocus false: não refetch ao voltar à aba
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,        // 1 min
      gcTime: 5 * 60 * 1000,        // 5 min
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
    },
  },
});

import { isSupabaseConfigured } from './integrations/supabase/client';


// -----------------------------------------------------------------------
// GUARD: Supabase credentials missing — show friendly screen instead of
// letting AuthContext crash with a blank white screen.
// -----------------------------------------------------------------------

const App = () => {
  if (!isSupabaseConfigured) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', background: '#0a0f1f', color: '#fff',
        fontFamily: 'system-ui, -apple-system, sans-serif', textAlign: 'center',
        padding: '2rem', flexDirection: 'column', gap: '1rem',
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%',
          background: 'rgba(239,68,68,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '0.5rem',
        }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <h1 style={{ color: "#ef4444", fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Configuracao Necessaria</h1>
        <p style={{ color: "#a1a1aa", maxWidth: 400, lineHeight: 1.6, margin: 0 }}>
          As variaveis de ambiente do Supabase nao estao configuradas neste deploy.<br/>
          Configure <code style={{ background: "#1a1a2e", padding: '2px 6px', borderRadius: 4, fontSize: '0.85rem' }}>VITE_SUPABASE_URL</code> e <code style={{ background: "#1a1a2e", padding: '2px 6px', borderRadius: 4, fontSize: '0.85rem' }}>VITE_SUPABASE_PUBLISHABLE_KEY</code> no painel da plataforma de deploy.
        </p>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: '1rem', padding: '12px 24px', background: '#047857',
            color: '#fff', border: 'none', borderRadius: 12, cursor: 'pointer',
            fontWeight: 700, fontSize: '1rem',
          }}
        >
          Tentar Novamente
        </button>
      </div>
    );
  }

  return (
  <ThemeProvider defaultTheme="system">
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <LocationProvider>
        <CountryProvider>
          <ProvinceProvider>
          <CartProvider>
          <ShopifyCartProvider>
            <DataSaverProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                <OAuthCallbackHandler>
                <Suspense fallback={<LoadingScreen />}>
                <Routes>
                  {/* Main App Routes */}
                  <Route element={<AppLayout />}>
                    {/* App home na raiz (sem landing intermédia) + alias /app */}
                    <Route path="/" element={<AppHome />} />
                    <Route path="/app" element={<AppHome />} />
                    <Route path="/auth/oauth/consent" element={<OAuthConsent />} />
                    <Route path="/pharmacy" element={<Pharmacy />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                    <Route path="/store/:id" element={<StoreDetail />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/addresses" element={<Addresses />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/help" element={<Help />} />
                    <Route path="/assistente-ia" element={<AiAssistant />} />
                    <Route path="/rewards" element={<Rewards />} />
                    <Route path="/vouchers" element={<Vouchers />} />
                    <Route path="/savings" element={<Savings />} />
                    <Route path="/order/:id" element={<OrderTracking />} />
                    <Route path="/health/doctors" element={<Doctors />} />
                    <Route path="/health/book/:doctorId" element={<BookConsultation />} />
                    <Route path="/health/consultations" element={<MyConsultations />} />
                    <Route path="/health/cancel/:id" element={<CancelAppointment />} />
                    <Route path="/health/sessions" element={<VideoSessions />} />
                    <Route path="/health/consultation/:id" element={<ConsultationChat />} />
                    <Route path="/health/profile" element={<HealthProfile />} />
                    <Route path="/health/prescriptions" element={<MyPrescriptions />} />
                    <Route path="/health/prescription/:id" element={<PrescriptionDetail />} />
                    <Route path="/health/journal" element={<HealthJournal />} />
                    <Route path="/health/scanner" element={<VisionScanner />} />
                    <Route path="/health/family" element={<FamilyHub />} />
                    <Route path="/health/voice-journal" element={<VoiceJournal />} />
                    <Route path="/health/maps" element={<MapsPremium />} />
                    <Route path="/health/circles" element={<SupportCircles />} />
                    <Route path="/health/riders" element={<HealthRidersNetwork />} />
                    <Route path="/health/deliveries" element={<PatientDeliveries />} />
                    <Route path="/health/workers" element={<HealthWorkerMarketplace />} />
                    <Route path="/health/workers/profile" element={<HealthWorkerProfile />} />
                    <Route path="/health/plans" element={<HealthPlans />} />
                    <Route path="/subscribe" element={<SubscribePlans />} />
                    <Route path="/subscribe/:planId" element={<Subscribe />} />
                    <Route path="/subscriptions" element={<MySubscriptions />} />
                    <Route path="/payment-settings" element={<PaymentSettings />} />
                    <Route path="/health/triage" element={<Triage />} />
                    <Route path="/health/meds" element={<MedsTracker />} />
                    <Route path="/health/score" element={<HealthScore />} />
                    <Route path="/health/meds-compare" element={<MedsCompare />} />
                    <Route path="/health/timeline" element={<HealthTimeline />} />
                    <Route path="/health/meds-availability" element={<MedsAvailability />} />
                    <Route path="/health/records" element={<MedicalRecords />} />
                    <Route path="/health/exams" element={<Exams />} />
                    <Route path="/health/exams/lab/:id" element={<LabDetail />} />
                    <Route path="/health/exams/my" element={<MyLabOrders />} />
                    <Route path="/health/education" element={<HealthEducationHub />} />

                    {/* ---- Loja Global (Shopify — dropshipping EUA/Canadá) ---- */}
                    <Route path="/shop" element={<ShopifyStore />} />
                    <Route path="/shop/p/:handle" element={<ShopifyProductPage />} />
                    <Route path="/shop/cart" element={<ShopifyCartPage />} />
                    <Route path="/shop/config" element={<ShopifySettings />} />
                    <Route path="/health/education/:slug" element={<HealthEducationHub />} />
                    <Route path="/health/veterinary" element={<Veterinary />} />
                    <Route path="/partners" element={<Partners />} />
                    <Route path="/referrals" element={<Referrals />} />
                    <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
                    <Route path="/wallet/withdraw" element={<ProtectedRoute><Withdraw /></ProtectedRoute>} />
                    <Route path="/favorites" element={<Favorites />} />
                    <Route path="/legal" element={<Legal />} />
                    <Route path="/legal/:type" element={<LegalDocs />} />
                    <Route path="/suggest-place" element={<SuggestPlace />} />
                    <Route path="/health/insurance" element={<Insurance />} />
                    <Route path="/insurance/:id" element={<InsuranceDetail />} />
                    <Route path="/insurance/register" element={<RegistrationWizard />} />
                    <Route path="/insurance/dashboard" element={<ProtectedRoute allowedRoles={['insurance']}><InsuranceDashboard /></ProtectedRoute>} />
                    <Route path="/ads" element={<Ads />} />
                    <Route path="/ads/new" element={<AdForm />} />
                    <Route path="/ads/mine" element={<MyAds />} />
                    <Route path="/health/facilities" element={<Facilities />} />
                    <Route path="/health/regional-directory" element={<RegionalDirectory />} />
                    <Route path="/health/explorer" element={<FacilityExplorer />} />
                    <Route path="/health/facilities/:id" element={<FacilityDetail />} />
                    <Route path="/health/nearby" element={<NearbyHealth />} />
                    <Route path="/blood" element={<BloodHub />} />
                    <Route path="/blood/register-donor" element={<BloodDonorRegister />} />
                    <Route path="/blood/request" element={<BloodRequestForm />} />
                    <Route path="/solidarity" element={<Solidarity />} />
                    <Route path="/planos" element={<MzPricingPlans />} />
                    <Route path="/planos-b2b" element={<MzB2BPlans />} />
                    <Route path="/notifications-center" element={<NotificationCenter />} />
                    <Route path="/monetizacao" element={<MonetizationHub />} />
                    <Route path="/educacao" element={<HealthEducationHub />} />
                    <Route path="/impacto" element={<PublicImpactDashboard />} />
                    <Route path="/rede-ape" element={<ApeNetwork />} />
                    <Route path="/ranking" element={<Ranking />} />
                  </Route>

                  {/* Rota protegida: destrava o primeiro admin (bootstrap) */}
                  <Route path="/admin/bootstrap" element={<AdminBootstrap />} />

                  {/* UK landing — marketing page, no layout */}
                  <Route path="/uk" element={<Landing />} />
                  <Route path="/uk/plans" element={<UkPlans />} />
                  <Route path="/uk/institutions" element={<UkInstitutions />} />
                  <Route path="/uk/subscriptions" element={<UkSubscriptions />} />

                  {/* Auth */}
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/auth/callback" element={<Auth />} />
                  <Route path="/auth/verify-email" element={<VerifyEmail />} />
                  <Route path="/auth/forgot-password" element={<ForgotPassword />} />
                  <Route path="/auth/change-password" element={<ChangePassword />} />
                  <Route path="/manager/login" element={<Suspense fallback={<LoadingScreen />}><ManagerLogin /></Suspense>} />
                  <Route path="/gestor/login" element={<Suspense fallback={<LoadingScreen />}><ManagerLogin /></Suspense>} />
                 <Route path="/verify/:code" element={<VerifyPrescription />} />
                  <Route path="/register" element={<RegistrationWizard />} />
                  <Route path="/register/professional" element={<ProfessionalTypeSelector />} />

                  {/* Vídeo-consulta (fullscreen, sem layout) */}
                  <Route path="/health/video/:id" element={<VideoConsultation />} />
                  <Route path="/health/room/:id" element={<ConsultationRoom />} />

                  {/* Admin Routes — APENAS admin global. Gestor regional tem o seu próprio painel em /manager. */}
                  <Route path="/admin" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>
                    </Suspense>
                  }>
                    <Route index element={<AdminHome />} />
                    <Route path="stores" element={<AdminStores />} />
                    <Route path="clinics" element={<AdminClinics />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="coupons" element={<AdminCoupons />} />
                    <Route path="products" element={<AdminProducts />} />
                    <Route path="reports" element={<AdminReports />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="drivers" element={<AdminDrivers />} />
                    <Route path="subscriptions" element={<AdminSubscriptions />} />
                    <Route path="subscription-plans" element={<AdminSubscriptionPlans />} />
                    <Route path="payment-accounts" element={<AdminPaymentAccounts />} />
                    <Route path="settings" element={<AdminSettings />} />
                    <Route path="change-password" element={<AdminChangePassword />} />
                    <Route path="wallets" element={<AdminWallets />} />
                    <Route path="commissions" element={<AdminCommissions />} />
                    <Route path="monetization" element={<AdminMonetization />} />
                    <Route path="platform-settings" element={<AdminPlatformSettings />} />
                    <Route path="referrals" element={<AdminReferrals />} />
                    <Route path="campaign-links" element={<CampaignLinks />} />
                    <Route path="transactions" element={<AdminTransactions />} />
                    <Route path="import" element={<AdminImport />} />
                    <Route path="curation" element={<AdminCuration />} />
                    <Route path="institutions" element={<AdminInstitutions />} />
                    <Route path="mz-importer" element={<AdminMzImporter />} />
                    <Route path="google-places-import" element={<GooglePlacesImport />} />
                    <Route path="insurance" element={<AdminInsurance />} />
                    <Route path="ads" element={<AdminAds />} />
                    <Route path="labs" element={<AdminLabs />} />
                    <Route path="mpesa-confirmations" element={<AdminMpesaConfirmations />} />
                    <Route path="global-metrics" element={<GlobalMetrics />} />
                    <Route path="ops-center" element={<OpsCenter />} />
                    <Route path="global-command" element={<GlobalCommandCenter />} />
                    <Route path="financial" element={<FinancialDashboard />} />
                    <Route path="country-settings" element={<CountrySettings />} />
                    <Route path="country-dashboard" element={<CountryDashboard />} />
                    <Route path="regional-onboarding" element={<RegionalOnboarding />} />
                    <Route path="regional-metrics" element={<RegionalMetrics />} />
                    <Route path="compliance" element={<ComplianceCommandCenter />} />
                    <Route path="compliance/partners" element={<PartnerVerification />} />
                    <Route path="compliance/documents" element={<DocumentVault />} />
                    <Route path="compliance/audit" element={<AuditTrail />} />
                    <Route path="compliance/insurance" element={<MicroInsurance />} />
                    <Route path="compliance/frameworks" element={<RegulatoryFrameworks />} />
                    <Route path="compliance/copilot" element={<MeddyCopilot />} />
                    <Route path="india" element={<IndiaInstitutionsPage />} />
                    <Route path="mz-verticals/ape" element={<ApeDashboard />} />
                    <Route path="mz-verticals/tb-dot" element={<TbDotPage />} />
                    <Route path="mz-verticals/art" element={<ArtAdherencePage />} />
                    <Route path="mz-verticals/malaria" element={<MalariaWorkflowPage />} />
                    <Route path="mz-verticals/maternal" element={<MaternalHealthPage />} />
                    <Route path="google-cloud" element={<GoogleCloudHub />} />
                    {/* regional-ceo/content/ranking movidos para rotas de topo
                        /regional-ceo etc. — o guard pai de /admin bloqueava
                        regional_ceo antes de chegar ao guard filho. */}
                    <Route path="country-onboarding" element={
                      <ProtectedRoute allowedRoles={['admin', 'regional_ceo']}>
                        <CountryOnboardingWizard />
                      </ProtectedRoute>
                    } />
                    <Route path="verification-workflow" element={
                      <ProtectedRoute allowedRoles={['admin', 'regional_ceo', 'regional_manager']}>
                        <AdminVerificationWorkflow />
                      </ProtectedRoute>
                    } />
                    <Route path="assign-country-manager" element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AssignCountryManager />
                      </ProtectedRoute>
                    } />
                    <Route path="country-permissions" element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <ManageCountryPermissions />
                      </ProtectedRoute>
                    } />
                    <Route path="branding" element={<CountryBranding />} />
                    <Route path="roles" element={<AdminRolesMatrix />} />
                    <Route path="assign-provincial-manager" element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AssignProvincialManager />
                      </ProtectedRoute>
                    } />
                    <Route path="provincial-permissions" element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <ManageProvincialPermissions />
                      </ProtectedRoute>
                    } />
                  </Route>

                  {/* Manager Routes — painel independente do gestor regional. Admin pode ver para debug. */}
                  <Route path="/manager" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['country_manager', 'admin']}><RegionalManagerDashboard /></ProtectedRoute>
                    </Suspense>
                  }>
                    <Route index element={<ManagerHome />} />
                    <Route path="users" element={<ManagerUsers />} />
                    <Route path="branding" element={<CountryBranding />} />
                    <Route path="content" element={<RegionalContentCMS />} />
                    {/* Páginas compartilhadas (usam os mesmos componentes admin mas
                        o isolamento de dados é feito via useManagedCountry + backend RLS) */}
                    <Route path="stores" element={<AdminStores />} />
                    <Route path="clinics" element={<AdminClinics />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="drivers" element={<AdminDrivers />} />
                    <Route path="reports" element={<AdminReports />} />
                    <Route path="metrics" element={<RegionalMetrics />} />
                  </Route>

                  {/* ── Painel Regional CEO — rota de TOPO (fora do guard /admin,
                      que só permite admin global) ── */}
                  <Route path="/regional-ceo" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'regional_ceo', 'regional_manager']}>
                        <RegionalCEODashboard />
                      </ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional-metrics" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'regional_ceo', 'regional_manager']}>
                        <RegionalMetrics />
                      </ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional-content" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'regional_ceo', 'regional_manager']}>
                        <RegionalContentCMS />
                      </ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional-ranking" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'regional_ceo', 'regional_manager']}>
                        <GlobalRanking />
                      </ProtectedRoute>
                    </Suspense>
                  } />
                  {/* Aliases antigos /admin/* para não quebrar bookmarks */}
                  <Route path="/admin/regional-ceo" element={<Navigate to="/regional-ceo" replace />} />
                  <Route path="/admin/regional-metrics" element={<Navigate to="/regional-metrics" replace />} />
                  <Route path="/admin/regional-content" element={<Navigate to="/regional-content" replace />} />
                  <Route path="/admin/global-ranking" element={<Navigate to="/regional-ranking" replace />} />

                  {/* ── Suite Regional (operação provincial real) ──
                      Páginas resgatadas, autocontidas (cada uma com o seu
                      header) — rotas irmãs, sem layout aninhado. */}
                  <Route path="/regional" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceOpsDashboard /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/facilities" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceFacilities /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/orders" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceOrders /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/riders" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceRiders /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/users" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceUsers /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/analytics" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceAnalytics /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/team" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceTeam /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/earnings" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceEarnings /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/content" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><RegionalContentCMS /></ProtectedRoute>
                    </Suspense>
                  } />
                  <Route path="/regional/settings" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['admin', 'country_manager', 'provincial_manager', 'regional_manager', 'regional_ceo']}><ProvinceSettings /></ProtectedRoute>
                    </Suspense>
                  } />

                  {/* Store Owner Routes — protegido ao nível da rota */}
                  <Route path="/store/register" element={<RegistrationWizard />} />
                  <Route path="/pharmacy/register" element={<RegistrationWizard />} />
                  <Route path="/store/dashboard" element={
                    <Suspense fallback={<LoadingScreen />}>
                      <ProtectedRoute allowedRoles={['store_owner']}><StoreOwnerDashboard /></ProtectedRoute>
                    </Suspense>
                  }>
                    <Route index element={<StoreHome />} />
                    <Route path="products" element={<StoreProducts />} />
                    <Route path="orders" element={<StoreOrders />} />
                    <Route path="reports" element={<StoreReports />} />
                    <Route path="settings" element={<StoreSettings />} />
                  </Route>

                  {/* Driver Routes — protegido ao nível da rota */}
                  <Route path="/driver/register" element={<RegistrationWizard />} />
                  <Route path="/driver/dashboard" element={<ProtectedRoute allowedRoles={['driver']}><DriverDashboard /></ProtectedRoute>} />
                  <Route path="/driver/history" element={<ProtectedRoute allowedRoles={['driver']}><DriverHistory /></ProtectedRoute>} />
                  <Route path="/driver/mode" element={<ProtectedRoute allowedRoles={['driver']}><RiderMode /></ProtectedRoute>} />
                  <Route path="/driver/active-trip" element={<ProtectedRoute allowedRoles={['driver']}><ActiveTrip /></ProtectedRoute>} />
                  <Route path="/driver/trips" element={<ProtectedRoute allowedRoles={['driver']}><RiderTrips /></ProtectedRoute>} />
                  <Route path="/driver/earnings" element={<ProtectedRoute allowedRoles={['driver']}><RiderEarnings /></ProtectedRoute>} />

                  {/* Doctor Routes — protegido ao nível da rota */}
                  <Route path="/doctor/register" element={<RegistrationWizard />} />
                  <Route path="/doctor/dashboard" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
                  <Route path="/doctor/patients" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorPatients /></ProtectedRoute>} />
                  <Route path="/doctor/prescription/new" element={<ProtectedRoute allowedRoles={['doctor']}><CreatePrescription /></ProtectedRoute>} />
                  <Route path="/doctor/availability" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorAvailability /></ProtectedRoute>} />
                  <Route path="/doctor/profile" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorProfile /></ProtectedRoute>} />
                  <Route path="/pharmacy/profile" element={<ProtectedRoute allowedRoles={['store_owner', 'pharmacy']}><PharmacyProfile /></ProtectedRoute>} />
                  <Route path="/institution/profile" element={<ProtectedRoute allowedRoles={['clinic', 'hospital']}><InstitutionProfile /></ProtectedRoute>} />

                  {/* Clinic Routes — protegido ao nível da rota */}
                  <Route path="/clinic/register" element={<RegistrationWizard />} />
                  <Route path="/hospital/register" element={<RegistrationWizard />} />
                  <Route path="/clinic/dashboard" element={<ProtectedRoute allowedRoles={['clinic', 'hospital']}><ClinicDashboard /></ProtectedRoute>} />

                  {/* Lab Routes — protegido ao nível da rota */}
                  <Route path="/lab/register" element={<RegistrationWizard />} />
                  <Route path="/lab/dashboard" element={<ProtectedRoute allowedRoles={['lab']}><LabDashboard /></ProtectedRoute>} />

                  {/* Invalid API/service paths must never render application data or routes. */}
                  <Route path="/api" element={<NotFound />} />
                  <Route path="/api/*" element={<NotFound />} />
                  <Route path="/graphql" element={<NotFound />} />
                  <Route path="/graphql/*" element={<NotFound />} />
                  <Route path="/server-status" element={<NotFound />} />
                  <Route path="/server-status/*" element={<NotFound />} />

                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
                </OAuthCallbackHandler>
                {/* Componentes PWA globais (offline indicator + update toast) */}
                <Suspense fallback={null}><SupabaseConfigBanner /></Suspense>
                <OfflineIndicator />
                <PWAUpdateToast />
                {/* Deep link handler — checks URL params on every page load */}
                <Suspense fallback={null}><DeepLinkHandler /></Suspense>
              </BrowserRouter>
            </TooltipProvider>
          </DataSaverProvider>
          </ShopifyCartProvider>
        </CartProvider>
      </ProvinceProvider>
      </CountryProvider>
    </LocationProvider>
  </AuthProvider>
  </QueryClientProvider>
  </ThemeProvider>
);
};

export default App;
