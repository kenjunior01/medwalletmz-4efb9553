import { describe, expect, it } from 'vitest';
import { mapOdsRow, mapPharmacyRow, mapScotlandRow } from '../../supabase/functions/uk-official-import/policy';
function ods() { const row = Array(27).fill(''); row[0] = 'A81001'; row[1] = 'THE DENSHAM SURGERY'; row[4] = 'HEALTH CENTRE'; row[7] = 'STOCKTON-ON-TEES'; row[9] = 'TS18 1HU'; row[12] = 'ACTIVE'; row[25] = 'RO76'; return row; }
describe('Official UK catalogue rules', () => {
  it('only imports active GP practices with the official GP role', () => {
    expect(mapOdsRow(ods(), 'gp')?.category).toBe('clinic');
    const closed = ods(); closed[11] = '20200101'; expect(mapOdsRow(closed, 'gp')).toBeNull();
    const inactive = ods(); inactive[12] = 'INACTIVE'; expect(mapOdsRow(inactive, 'gp')).toBeNull();
    const other = ods(); other[25] = 'RO75'; expect(mapOdsRow(other, 'gp')).toBeNull();
  });
  it('labels NHS sites honestly rather than declaring every site a hospital', () => {
    const row = ods(); row[12] = ''; expect(mapOdsRow(row, 'nhs_sites')?.category).toBe('nhs_site');
  });
  it('preserves published pharmacy hours, code and England-only coverage', () => {
    const row = mapPharmacyRow({ PHARMACY_ODS_CODE_F_CODE: 'FA002', PHARMACY_TRADING_NAME: 'ROWLANDS PHARMACY', ADDRESS_FIELD_1: '61 ARUNDEL AVENUE', ADDRESS_FIELD_3: 'STOCKPORT', POST_CODE: 'SK7 5LD', PHARMACY_OPENING_HOURS_SUNDAY: 'CLOSED' });
    expect(row?.id).toBe('pharmacy:FA002'); expect(row?.coverage).toBe('England'); expect(row?.opening_hours.SUNDAY).toBe('CLOSED'); expect(row?.phone).toBeNull();
  });
  it('rejects empty and malformed official records', () => {
    expect(mapOdsRow([], 'gp')).toBeNull(); expect(mapPharmacyRow({})).toBeNull();
  });
  it('does not classify appliance contractors as community pharmacies', () => {
    const record = mapPharmacyRow({ PHARMACY_ODS_CODE_F_CODE: 'FA001', PHARMACY_TRADING_NAME: 'APPLIANCE SERVICE', CONTRACT_TYPE: 'Appliance' });
    expect(record?.category).toBe('dispenser');
  });
  it('preserves Scottish hospital classification and excludes missing-value placeholders', () => {
    const hospital = mapScotlandRow({ HospitalCode: 'A101H', HospitalName: 'Arran War Memorial Hospital', AddressLine1: 'Lamlash', AddressLine2: 'Isle of Arran', AddressLine3: 'NA', Postcode: 'KA278LF' }, 'scot_hospitals');
    expect(hospital?.category).toBe('hospital'); expect(hospital?.coverage).toBe('Scotland'); expect(hospital?.address).toBe('Lamlash, Isle of Arran'); expect(hospital?.phone).toBeNull();
  });
});
