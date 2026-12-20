import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { OAuthCallbackHandler } from './OAuthCallbackHandler';

const { getSession, rpc } = vi.hoisted(() => ({ getSession: vi.fn(), rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getSession }, rpc } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));

function mount() {
  render(<MemoryRouter initialEntries={['/auth/callback']}>
    <OAuthCallbackHandler><Routes>
      <Route path="/auth/callback" element={<div>Retour</div>} />
      <Route path="/register" element={<div>Concluir registo</div>} />
      <Route path="/auth" element={<div>Entrar na conta</div>} />
    </Routes></OAuthCallbackHandler>
  </MemoryRouter>);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  window.history.replaceState(null, '', '/auth/callback?code=code-test');
  getSession.mockResolvedValue({ data: { session: { user: { id: 'test-user' } } }, error: null });
  rpc.mockResolvedValue({ error: null });
});
afterEach(cleanup);

describe('Conclusão de autenticação', () => {
  it('prepara o próprio perfil e abre o destino guardado no router', async () => {
    localStorage.setItem('pending_auth_next', '/register');
    mount();
    await screen.findByText('Concluir registo');
    expect(rpc).toHaveBeenCalledWith('ensure_current_user_profile');
    expect(localStorage.getItem('pending_auth_next')).toBeNull();
  });
  it('nunca segue um destino externo guardado', async () => {
    localStorage.setItem('pending_auth_next', '//malicious.example');
    mount();
    await screen.findByText('Entrar na conta');
  });
  it('não avança quando o perfil não foi preparado', async () => {
    rpc.mockResolvedValue({ error: new Error('Perfil indisponível') });
    mount();
    await screen.findByText('Perfil indisponível');
    expect(screen.queryByText('Entrar na conta')).toBeNull();
  });
  it('permite nova tentativa quando a autorização é cancelada', async () => {
    window.history.replaceState(null, '', '/auth/callback?error=access_denied');
    mount();
    await screen.findByText('A Google não autorizou esta entrada. Volte a escolher a conta e confirme a autorização.');
    fireEvent.click(screen.getByRole('button', { name: /^Tentar novamente$/ }));
    await waitFor(() => expect(screen.queryByText('Entrar na conta')).not.toBeNull());
    expect(getSession).not.toHaveBeenCalled();
  });
});
