import { describe, expect, it, vi } from 'vitest';
vi.mock('@/integrations/supabase/client',()=>({supabase:{}}));
import { facilityTable, mergeFacilities } from './facilityDirectory';
describe('Institutions have their own catalogues',()=>{
 it('reads hospitals and labs from their own tables',()=>{expect(facilityTable('hospital')).toBe('hospitals');expect(facilityTable('laboratory')).toBe('laboratories');expect(facilityTable('clinic')).toBe('clinics');});
 it('preserves legacy hospitals without duplicating migrated records',()=>{expect(mergeFacilities([{id:'new',legacy_clinic_id:'old'}],[{id:'old'},{id:'legacy-only'}],'hospital')).toEqual([{id:'new',legacy_clinic_id:'old',type:'hospital'},{id:'legacy-only',type:'hospital'}]);});
});
