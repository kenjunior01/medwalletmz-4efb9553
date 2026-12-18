DROP TRIGGER IF EXISTS guard_health_worker_verification ON public.health_worker_profiles;
CREATE TRIGGER guard_health_worker_verification
BEFORE INSERT OR UPDATE ON public.health_worker_profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('is_verified', 'verified_at');

DROP TRIGGER IF EXISTS guard_insurance_company_verification ON public.insurance_companies;
CREATE TRIGGER guard_insurance_company_verification
BEFORE INSERT OR UPDATE ON public.insurance_companies
FOR EACH ROW EXECUTE FUNCTION public.guard_selected_privileged_fields('is_verified');