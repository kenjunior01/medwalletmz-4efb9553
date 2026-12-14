export const SOURCES = {
  scot_gp: { url: 'https://www.opendata.nhs.scot/dataset/f23655c3-6e23-4103-a511-a80d998adb90/resource/ddfcdb81-860a-4851-8925-a094b63e1a00/download/practice_contact_details_20261001_opendata.csv', coverage: 'Scotland', edition: '1 October 2026' },
  scot_hospitals: { url: 'https://www.opendata.nhs.scot/dataset/cbd1802e-0e04-4282-88eb-d7bdcfb120f0/resource/c698f450-eeed-41a0-88f7-c1e40a568acc/download/hospitals.csv', coverage: 'Scotland', edition: 'NHS hospital lookup (September 2026)' },
  scot_dispensers: { url: 'https://www.opendata.nhs.scot/dataset/a30fde16-1226-49b3-b13d-eb90e39c2058/resource/da1053b6-f02c-4010-9226-964151f1d2ee/download/dispenser_contactdetails_202608.csv', coverage: 'Scotland', edition: 'August 2026' },
  gp: { url: 'https://www.odsdatasearchandexport.nhs.uk/api/getReport?report=epraccur', coverage: 'England and Wales', edition: 'ODS dynamic report' },
  ni_gp: { url: 'https://www.odsdatasearchandexport.nhs.uk/api/getReport?report=npraccur', coverage: 'Northern Ireland', edition: 'ODS dynamic report' },
  nhs_sites: { url: 'https://www.odsdatasearchandexport.nhs.uk/api/getReport?report=ets', coverage: 'England and Wales', edition: 'ODS dynamic report' },
  pharmacy: { url: 'https://opendata.nhsbsa.net/dataset/240d142d-df82-4e97-b051-12371519e4e1/resource/33da902b-b951-4a86-a0ee-5eb8e2139e49/download/consol_pharmacy_list_202627q2.csv', coverage: 'England', edition: '2026/27 Q2 (30 September 2026)' },
} as const;
export type Dataset = keyof typeof SOURCES;
export function mapOdsRow(row: string[], dataset: 'gp' | 'ni_gp' | 'nhs_sites') {
  if (row.length < 22 || !row[0]?.trim() || !row[1]?.trim()) return null;
  if (row[11]?.trim()) return null; // Only sites with no legal end date.
  if (dataset !== 'nhs_sites' && row[12] !== 'ACTIVE') return null;
  if (dataset === 'gp' && row[25] !== 'RO76') return null; // Exclude prescribing cost centres that are not GP practices.
  return { id: `${dataset}:${row[0]}`, source_code: row[0], source_dataset: dataset, name: row[1].trim(),
    category: dataset === 'nhs_sites' ? 'nhs_site' : 'clinic',
    address: row.slice(4, 9).map(x => x.trim()).filter(Boolean).join(', '), city: row[7]?.trim() || null,
    postcode: row[9]?.trim() || null, phone: row[17]?.trim() || null, opening_hours: null,
    coverage: SOURCES[dataset].coverage, source_url: SOURCES[dataset].url, source_edition: SOURCES[dataset].edition };
}
export function mapPharmacyRow(row: Record<string, string>) {
  const code = row.PHARMACY_ODS_CODE_F_CODE?.trim(); const name = row.PHARMACY_TRADING_NAME?.trim();
  if (!code || !name) return null;
  const days = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'];
  return { id: `pharmacy:${code}`, source_code: code, source_dataset: 'pharmacy', name,
    category: row.CONTRACT_TYPE?.toLowerCase().includes('appliance') ? 'dispenser' : 'pharmacy',
    address: ['ADDRESS_FIELD_1','ADDRESS_FIELD_2','ADDRESS_FIELD_3','ADDRESS_FIELD_4'].map(k => row[k]?.trim()).filter(Boolean).join(', '),
    city: row.ADDRESS_FIELD_3?.trim() || null, postcode: row.POST_CODE?.trim() || null, phone: null,
    opening_hours: Object.fromEntries(days.map(day => [day, row[`PHARMACY_OPENING_HOURS_${day}`]?.trim() || null])),
    coverage: SOURCES.pharmacy.coverage, source_url: SOURCES.pharmacy.url, source_edition: SOURCES.pharmacy.edition };
}

export function mapScotlandRow(row: Record<string, string>, dataset: 'scot_gp' | 'scot_hospitals' | 'scot_dispensers') {
  const clean = (value?: string) => value?.trim() && !['NA','N/A'].includes(value.trim()) ? value.trim() : null;
  const dispenser = dataset === 'scot_dispensers';
  const hospital = dataset === 'scot_hospitals';
  const code = clean(row[dispenser ? 'DispCode' : hospital ? 'HospitalCode' : 'PracticeCode']);
  const name = clean(row[dispenser ? 'DispLocationName' : hospital ? 'HospitalName' : 'GPPracticeName']);
  if (!code || !name) return null;
  const prefix = dispenser ? 'DispLocationAddress' : 'AddressLine';
  const parts = [1,2,3,4].map(n => clean(row[`${prefix}${n}`])).filter(Boolean);
  return { id: `${dataset}:${code}`, source_code: code, source_dataset: dataset, name,
    category: dispenser ? 'dispenser' : hospital ? 'hospital' : 'clinic',
    address: parts.join(', '), city: parts.length > 1 ? parts[parts.length - 1] : null,
    postcode: clean(row[dispenser ? 'DispLocationPostcode' : 'Postcode']),
    phone: clean(row[dispenser ? 'DispLocationTelNo' : 'TelephoneNumber']), opening_hours: null,
    coverage: SOURCES[dataset].coverage, source_url: SOURCES[dataset].url, source_edition: SOURCES[dataset].edition };
}
