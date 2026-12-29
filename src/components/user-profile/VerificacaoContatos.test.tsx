// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ContaPessoaCard from './ContaPessoaCard';
import type { MeuPerfilResponse } from '@/types/api';

const api = vi.hoisted(() => ({
  enviarLink: vi.fn(),
  estadoTelefone: vi.fn(),
  enviarSms: vi.fn(),
  confirmarSms: vi.fn(),
}));

vi.mock('./ContatoComConfirmacao', () => ({ default: () => null }));
vi.mock('@/lib/api', () => ({
  tokenStorage: { get: () => 'jwt' },
  perfilService: {
    verificacaoTelefone: api.estadoTelefone,
    solicitarVerificacaoTelefone: api.enviarSms,
    confirmarVerificacaoTelefone: api.confirmarSms,
  },
}));
vi.mock('@/lib/api/services/email.service', () => ({ emailAuthService: { solicitarVerificacaoEmail: api.enviarLink } }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const perfil = (tipo: string, extra: Record<string, unknown> = {}) => ({
  tipo, nome: 'Ana', status: 'ativo', email: 'ana@escola.ao', email_verificado: false, telefone: '923000111', ...extra,
} as unknown as MeuPerfilResponse);

describe.each(['secretario', 'professor', 'encarregado'])('verificação de contatos (%s)', (tipo) => {
  it('mostra o estado e envia o link e o código', async () => {
    api.estadoTelefone.mockResolvedValue({ disponivel: true, verificado: false, pode_verificar: true, telefone_mascarado: '92*****11' });
    api.enviarLink.mockResolvedValue({ success: true });
    api.enviarSms.mockResolvedValue({ desafio_id: 'd1' });
    api.confirmarSms.mockResolvedValue({ verificado: true });
    const atualizar = vi.fn();
    render(<ContaPessoaCard profile={perfil(tipo)} onAtualizado={atualizar} />);

    expect(screen.getByText('E-mail ana@escola.ao: por verificar')).toBeTruthy();
    fireEvent.click(screen.getByText('Enviar link de verificação'));
    fireEvent.click(await screen.findByText('Já confirmei'));
    expect(api.enviarLink).toHaveBeenCalledWith('jwt');
    expect(atualizar).toHaveBeenCalled();

    fireEvent.click(await screen.findByText('Enviar código por SMS'));
    const campo = await screen.findByRole('textbox');
    fireEvent.change(campo, { target: { value: '123456' } });
    fireEvent.click(screen.getByText('Confirmar'));
    await waitFor(() => expect(api.confirmarSms).toHaveBeenCalledWith('d1', '123456'));
  });
});

describe('verificação indisponível', () => {
  it('diz porquê em vez de sumir', async () => {
    api.estadoTelefone.mockRejectedValue(new Error('fora'));
    render(<ContaPessoaCard profile={perfil('professor', { email: '' })} />);
    expect(screen.getByText('E-mail: nenhum registado')).toBeTruthy();
    expect(await screen.findByText('Não foi possível consultar a verificação agora.')).toBeTruthy();
    expect(screen.getByText('Tentar novamente')).toBeTruthy();
  });

  it('pede um telefone quando a conta não tem um válido e mostra o contato verificado', async () => {
    api.estadoTelefone.mockResolvedValue({ disponivel: true, verificado: false, pode_verificar: false, telefone_mascarado: null });
    render(<ContaPessoaCard profile={perfil('encarregado', { telefone: '', email_verificado: true })} />);
    expect(screen.getByText('E-mail ana@escola.ao: verificado')).toBeTruthy();
    expect(screen.queryByText('Enviar link de verificação')).toBeNull();
    expect(await screen.findByText(/telefone móvel de 9 dígitos/)).toBeTruthy();
  });
});
