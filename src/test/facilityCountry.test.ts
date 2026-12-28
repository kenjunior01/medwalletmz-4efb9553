import { beforeEach, describe, expect, it, vi } from 'vitest';
const mock=vi.hoisted(()=>({ data:{} as Record<string, any[]>, queries:[] as any[] }));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:(table:string)=>{
 const filters:Record<string,any>={};
 const q:any={select:()=>q,eq:(k:string,v:any)=>{filters[k]=v;return q;},order:()=>q,limit:async()=>{
  mock.queries.push({table,filters});
  return {data:(mock.data[table]??[]).filter(row=>Object.entries(filters).every(([k,v])=>row[k]===v)),error:null};
 }};return q;
}}}));
import { listFacilities } from '@/lib/facilityDirectory';
beforeEach(()=>{mock.queries=[];mock.data={
 clinics:[{id:'mz',name:'Clínica MZ',type:'clinic',is_active:true,country_id:'MZ'},{id:'gb',name:'Clínica GB',type:'clinic',is_active:true,country_id:'GB'},{id:'gbhospital',name:'Hospital GB',type:'hospital',is_active:true,country_id:'GB'}],
 hospitals:[{id:'h1',is_active:true}], laboratories:[{id:'lmz',is_active:true,country_id:'MZ'},{id:'lgb',is_active:true,country_id:'GB'}],
};});
describe('diretório filtrado por país',()=>{
 it('filtra clínicas e laboratórios antes de limitar os resultados',async()=>{
  expect((await listFacilities('clinic',undefined,'MZ')).map(r=>r.id)).toEqual(['mz']);
  expect((await listFacilities('laboratory',undefined,'GB')).map(r=>r.id)).toEqual(['lgb']);
  expect(mock.queries.filter(q=>q.table==='laboratories')[0].filters.country_id).toBe('GB');
 });
 it('não mistura hospitais sem país de Moçambique com registos do Reino Unido',async()=>{
  expect((await listFacilities('hospital',undefined,'GB')).map(r=>r.id)).toEqual(['gbhospital']);
  expect(mock.queries.some(q=>q.table==='hospitals')).toBe(false);
  expect((await listFacilities('hospital',undefined,'MZ')).map(r=>r.id)).toEqual(['h1']);
 });
});
