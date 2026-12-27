// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const servico = vi.hoisted(() => ({
  listar: vi.fn(),
  listarPermissoes: vi.fn(),
  reenviarCredenciais: vi.fn(),
  desativar: vi.fn(),
  ativar: vi.fn(),
  eliminar: vi.fn(),
  criar: vi.fn(),
  editar: vi.fn(),
}));

vi.mock('@/lib/api', () => ({ secretarioService: servico }));
vi.mock('@/context/ModulosContext', () => ({ useModulos: () => ({ emDemonstracao: false }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));
vi.mock('@/components/contas/PermissoesPicker', () => ({ default: () => null, expandirImplicadas: (_c: unknown, p: string[]) => p }));

import SecretariosPageContent from './PageContent';

const conta = (extra: object) => ({
  id: 'id-1', tipo: 'secretario', codigo: 'SC000001', nome: 'Secretária Um', genero: 'feminino', data_nascimento: '1990-01-01',
  email: null, email_verificado: false, telefone: '923456789', status: 'ativo', permissoes: ['turmas.ver'], created_at: '2026-01-01', ...extra,
});

describe('Secretários: Reenviar credenciais', () => {
  beforeEach(() => {
    Object.values(servico).forEach((f) => f.mockReset());
    servico.listarPermissoes.mockResolvedValue({ data: [{ chave: 'turmas.ver', rotulo: 'Ver turmas', descricao: '', grupo: 'Turmas' }] });
  });
  afterEach(() => vi.restoreAllMocks());

  it('sem e-mail confirma por SMS, reenvia e mostra o resultado; a conta continua na lista', async () => {
    servico.listar.mockResolvedValue({ data: [conta({ deve_alterar_senha: true })], total: 1 });
    servico.reenviarCredenciais.mockResolvedValue({ message: 'credenciais redefinidas', credenciais: { canal: 'sms', enviada: true } });

    render(<SecretariosPageContent />);
    expect(await screen.findByText('Credenciais pendentes')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar credenciais' }));

    expect((await screen.findByRole('alertdialog')).textContent).toContain('por SMS');
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar' }));
    await waitFor(() => expect(servico.reenviarCredenciais).toHaveBeenCalledWith('id-1'));
    expect(await screen.findByText(/reenviadas por SMS/)).toBeTruthy();
    expect(servico.eliminar).not.toHaveBeenCalled();
    expect(servico.desativar).not.toHaveBeenCalled();
  });

  it('com e-mail cadastrado a confirmação diz e-mail', async () => {
    servico.listar.mockResolvedValue({ data: [conta({ email: 'sec@escola.ao' })], total: 1 });
    servico.reenviarCredenciais.mockResolvedValue({ message: 'ok', credenciais: { canal: 'email', enviada: true } });
    render(<SecretariosPageContent />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar credenciais' }));
    expect((await screen.findByRole('alertdialog')).textContent).toContain('por e-mail');
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar' }));
    expect(await screen.findByText(/reenviadas por e-mail/)).toBeTruthy();
  });

  it('cancelar a confirmação não chama o servidor', async () => {
    servico.listar.mockResolvedValue({ data: [conta({})], total: 1 });
        render(<SecretariosPageContent />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar credenciais' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(servico.reenviarCredenciais).not.toHaveBeenCalled();
  });

  it('envio que falhou: avisa que a senha foi redefinida e que a conta continua ativa (nada é apagado)', async () => {
    servico.listar.mockResolvedValue({ data: [conta({})], total: 1 });
    servico.reenviarCredenciais.mockResolvedValue({ message: 'ok', credenciais: { canal: 'sms', enviada: false, motivo: 'falha_envio' } });
    render(<SecretariosPageContent />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar credenciais' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar' }));
    expect(await screen.findByText(/continua ativa/)).toBeTruthy();
    expect(servico.eliminar).not.toHaveBeenCalled();
    // o botão segue disponível para nova tentativa
    expect(screen.getByRole('button', { name: 'Reenviar credenciais' })).toBeTruthy();
  });

  it('conta desativada não mostra o botão', async () => {
    servico.listar.mockResolvedValue({ data: [conta({ status: 'inativo' })], total: 1 });
    render(<SecretariosPageContent />);
    await screen.findByText('Secretária Um');
    expect(screen.queryByRole('button', { name: 'Reenviar credenciais' })).toBeNull();
  });
});

describe('Secretários: dica das permissões (Parte 46)', () => {
  it('mostra os nomes e nunca a chave de uma permissão sem nome', async () => {
    Object.values(servico).forEach((f) => f.mockReset());
    servico.listar.mockResolvedValue({ data: [conta({ permissoes: ['turmas.ver', 'chave.sem_nome'] })], total: 1 });
    servico.listarPermissoes.mockResolvedValue({ data: [{ chave: 'turmas.ver', rotulo: 'Ver turmas', descricao: '', grupo: 'Turmas' }] });
    const { container } = render(<SecretariosPageContent />);
    expect(await screen.findByTitle('Ver turmas')).toBeTruthy();
    expect(container.innerHTML).not.toContain('chave.sem_nome');
    expect(container.innerHTML).not.toContain('turmas.ver');
  });
});

describe('Secretários: e-mail obrigatório (Parte 31)', () => {
  beforeEach(() => {
    Object.values(servico).forEach((f) => f.mockReset());
    servico.listar.mockResolvedValue({ data: [], total: 0 });
    servico.listarPermissoes.mockResolvedValue({ data: [{ chave: 'turmas.ver', rotulo: 'Ver turmas', descricao: '', grupo: 'Turmas' }] });
  });

  it('o formulário marca o e-mail como obrigatório e não envia sem ele', async () => {
    render(<SecretariosPageContent />);
    const novo = await screen.findByRole('button', { name: 'Novo secretário' });
    await waitFor(() => expect((novo as HTMLButtonElement).disabled).toBe(false));
    await userEvent.click(novo);
    expect(screen.getByText('E-mail *')).toBeTruthy();
    expect(servico.criar).not.toHaveBeenCalled();
  });
});
