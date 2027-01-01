// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

import AtivarContaPageContent from './PageContent';
import { ativacaoService } from '@/lib/api/services';

vi.mock('@/lib/api/services', () => ({ ativacaoService: { ativar: vi.fn() } }));
vi.mock('@/lib/api', () => ({ tokenStorage: { remove: vi.fn() } }));

const ativar = vi.mocked(ativacaoService.ativar);

const preencher = (senha: string) => {
  fireEvent.change(document.getElementById('nova_senha')!, { target: { value: senha } });
  fireEvent.change(document.getElementById('confirmacao')!, { target: { value: senha } });
  fireEvent.click(screen.getByRole('button', { name: 'Definir senha' }));
};

describe('/ativar-conta', () => {
  // Com chavetas: o que o beforeEach devolve é chamado como limpeza.
  beforeEach(() => {
    ativar.mockReset();
  });
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
  });

  it('lê a chave depois do "#", tira-a do endereço e não a usa ao abrir', async () => {
    window.history.replaceState(null, '', '/ativar-conta#CHAVE_abc-123');
    ativar.mockResolvedValue({ message: 'ok' });
    render(<AtivarContaPageContent />);
    await waitFor(() => expect(window.location.hash).toBe(''));
    expect(ativar).not.toHaveBeenCalled();
    preencher('SenhaNova#2026');
    await waitFor(() => expect(ativar).toHaveBeenCalledWith('CHAVE_abc-123', 'SenhaNova#2026'));
    expect(await screen.findByText('Senha definida!')).toBeTruthy();
  });

  it('sem chave avisa e não envia', () => {
    window.history.replaceState(null, '', '/ativar-conta');
    render(<AtivarContaPageContent />);
    expect(screen.getByText(/O link está incompleto/)).toBeTruthy();
    preencher('SenhaNova#2026');
    expect(ativar).not.toHaveBeenCalled();
  });

  it('mostra a recusa do servidor', async () => {
    window.history.replaceState(null, '', '/ativar-conta#gasta');
    ativar.mockRejectedValue(new Error('link de ativação inválido, já usado ou expirado'));
    render(<AtivarContaPageContent />);
    await waitFor(() => expect(window.location.hash).toBe(''));
    preencher('SenhaNova#2026');
    expect(await screen.findByText('link de ativação inválido, já usado ou expirado')).toBeTruthy();
  });
});
