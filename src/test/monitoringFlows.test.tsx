import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useState } from 'react';
const mocks = vi.hoisted(() => ({
 user: { id: 'manager' } as any, roles: ['provincial_manager'] as string[], resend: vi.fn(),
 listener: null as any, rpc: vi.fn(), getSession: vi.fn(),
}));
vi.mock('@/contexts/CountryContext', () => ({ useCountry: () => ({ t: (k:string) => ({ 'auth.enter_email':'Seu email', 'auth.resend_email':'Reenviar link' }[k] ?? k), country: { id:'MZ' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
 auth: { resend:mocks.resend, getSession:mocks.getSession, onAuthStateChange: (listener:any) => { mocks.listener=listener; return { data:{ subscription:{ unsubscribe:vi.fn() } } }; } },
 rpc:mocks.rpc, from: () => ({ select: () => ({ eq: async () => ({ data:mocks.roles.map(role=>({role})), error:null }) }) }),
} }));
vi.mock('@/services/offline/OfflineManager', () => ({ offlineManager:{ init:vi.fn(), cacheAll:async()=>{}, clearCache:async()=>{}, clearUserCache:async()=>{} } }));
vi.mock('@/services/analytics', () => ({ identifyUser:async()=>{}, resetAnalytics:async()=>{} }));
vi.mock('@/lib/analytics', () => ({ trackGaEvent:vi.fn() }));
vi.mock('@/integrations/lovable/index', () => ({ lovable:{} }));
vi.mock('@/lib/logger', () => ({ logger:{ info:vi.fn(), warn:vi.fn(), error:vi.fn() }, logInfo:vi.fn(), logWarn:vi.fn(), logError:vi.fn(), newRequestId:()=> 'test' }));
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import VerifyEmail from '@/pages/auth/VerifyEmail';

afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); mocks.roles=['customer']; mocks.rpc.mockResolvedValue({error:null}); mocks.getSession.mockResolvedValue({data:{session:{user:{id:'u1'}}},error:null}); mocks.resend.mockResolvedValue({error:null}); });

function Draft() {
 const { loading } = useAuth();
 return loading ? <p>A carregar</p> : <DraftField />;
}
function DraftField() {
 const [value,setValue]=useState('');
 return <input aria-label="Rascunho" value={value} onChange={e=>setValue(e.target.value)} />;
}
describe('sessão e rascunhos', () => {
 it('mantém o formulário enquanto SIGNED_IN e USER_UPDATED da mesma conta carregam papéis', async () => {
  render(<AuthProvider><Draft /></AuthProvider>);
  const input=await screen.findByRole('textbox',{name:'Rascunho'});
  fireEvent.change(input,{target:{value:'consulta por terminar'}});
  let finish:any;
  mocks.rpc.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
  for (const event of ['SIGNED_IN','USER_UPDATED']) {
   act(()=>mocks.listener(event,{user:{id:'u1'}}));
   await waitFor(()=>expect(mocks.rpc).toHaveBeenCalled());
   expect((screen.getByRole('textbox',{name:'Rascunho'}) as HTMLInputElement).value).toBe('consulta por terminar');
   await waitFor(()=>expect(finish).toBeTypeOf('function'));
   await act(async()=>{finish({error:null});});
   expect((screen.getByRole('textbox',{name:'Rascunho'}) as HTMLInputElement).value).toBe('consulta por terminar');
  }
 });
});

describe('reenvio de email', () => {
 it('permite escrever a morada completa e envia-a sem desmontar ao primeiro carácter', async () => {
  render(<MemoryRouter><AuthProvider><VerifyEmail /></AuthProvider></MemoryRouter>);
  const input=screen.getByRole('textbox',{name:'Seu email'});
  fireEvent.change(input,{target:{value:'a'}});
  expect((screen.getByRole('textbox',{name:'Seu email'}) as HTMLInputElement).value).toBe('a');
  fireEvent.change(input,{target:{value:'ana@example.com'}});
  fireEvent.click(screen.getByRole('button',{name:'Reenviar link'}));
  await waitFor(()=>expect(mocks.resend).toHaveBeenCalledWith(expect.objectContaining({email:'ana@example.com'})));
  fireEvent.click(await screen.findByRole('button',{name:'Usar outro email'}));
  expect((screen.getByRole('textbox',{name:'Seu email'}) as HTMLInputElement).value).toBe('ana@example.com');
 });
});


describe('destinos de gestores nas páginas protegidas', () => {
 it.each(['provincial_manager', 'regional_manager'])('retira %s de /manager sem redirecionar para a mesma página', async role => {
  mocks.roles=[role];
  render(<MemoryRouter initialEntries={['/manager']}><AuthProvider><Routes>
   <Route path="/manager" element={<ProtectedRoute allowedRoles={['country_manager','admin']}><p>Painel nacional</p></ProtectedRoute>} />
   <Route path="/regional" element={<ProtectedRoute allowedRoles={['provincial_manager','regional_manager']}><h1>Painel regional</h1></ProtectedRoute>} />
  </Routes></AuthProvider></MemoryRouter>);
  expect(await screen.findByRole('heading',{name:'Painel regional'})).toBeTruthy();
  expect(screen.queryByText('Painel nacional')).toBeNull();
 });
});
