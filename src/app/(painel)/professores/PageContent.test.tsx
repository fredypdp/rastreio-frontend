// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const professorSvc = vi.hoisted(() => ({
  listar: vi.fn(),
  reenviarCredenciais: vi.fn(),
  eliminar: vi.fn(),
  desativar: vi.fn(),
  ativar: vi.fn(),
  criar: vi.fn(),
  atribuirDisciplina: vi.fn(),
  removerDisciplina: vi.fn(),
}));
const contexto = vi.hoisted(() => ({ emDemonstracao: false, user: { tipo: 'academia' } as Record<string, unknown> }));

vi.mock('@/lib/api', () => ({
  professorService: professorSvc,
  academiaService: { listarMaterias: vi.fn().mockResolvedValue({ data: [] }), listarCursos: vi.fn().mockResolvedValue({ data: [] }) },
}));
vi.mock('@/context/ModulosContext', () => ({ useModulos: () => ({ emDemonstracao: contexto.emDemonstracao }) }));
vi.mock('@/hooks/useUserCookie', () => ({ useUserCookie: () => ({ user: contexto.user }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));
vi.mock('next/link', () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import ProfessoresPageContent from './PageContent';

const professor = (extra: object = {}) => ({
  professor: {
    id: 'prof-1', tipo: 'professor', codigo: 'PF000001', nome: 'Professor Um', genero: 'masculino', data_nascimento: '1985-01-01',
    email: null, email_verificado: false, telefone: '923456789', status: 'ativo', created_at: '2026-01-01', ...extra,
  },
  vinculos: [],
  disciplinas: [],
});

describe('Professores: Reenviar credenciais', () => {
  beforeEach(() => {
    Object.values(professorSvc).forEach((f) => f.mockReset());
    contexto.emDemonstracao = false;
    contexto.user = { tipo: 'academia' };
  });
  afterEach(() => vi.restoreAllMocks());

  it('academia: confirma por SMS, reenvia e avisa; nada é apagado', async () => {
    professorSvc.listar.mockResolvedValue({ data: [professor({ deve_alterar_senha: true })], total: 1 });
    professorSvc.reenviarCredenciais.mockResolvedValue({ message: 'ok', credenciais: { canal: 'sms', enviada: true } });
    render(<ProfessoresPageContent />);
    expect(await screen.findByText('Credenciais pendentes')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar credenciais' }));
    expect((await screen.findByRole('alertdialog')).textContent).toContain('por SMS');
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar' }));
    await waitFor(() => expect(professorSvc.reenviarCredenciais).toHaveBeenCalledWith('prof-1'));
    expect(await screen.findByText(/reenviadas por SMS/)).toBeTruthy();
    expect(professorSvc.eliminar).not.toHaveBeenCalled();
    expect(professorSvc.desativar).not.toHaveBeenCalled();
  });

  it('na demonstração a confirmação diz e-mail', async () => {
    contexto.emDemonstracao = true;
    professorSvc.listar.mockResolvedValue({ data: [professor({ email: 'p@escola.ao' })], total: 1 });
    professorSvc.reenviarCredenciais.mockResolvedValue({ message: 'ok', credenciais: { canal: 'email', enviada: true } });
    render(<ProfessoresPageContent />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar credenciais' }));
    expect((await screen.findByRole('alertdialog')).textContent).toContain('por e-mail');
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar' }));
    expect(await screen.findByText(/reenviadas por e-mail/)).toBeTruthy();
  });

  it('erro do servidor (intervalo de 10 minutos) mostra a mensagem dele e mantém a conta', async () => {
    const { ApiError } = await import('@/lib/api/client');
    professorSvc.listar.mockResolvedValue({ data: [professor()], total: 1 });
    professorSvc.reenviarCredenciais.mockRejectedValue(new ApiError(429, 'Too Many Requests', { message: 'Aguarde 7 minutos para reenviar.' } as never));
    render(<ProfessoresPageContent />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar credenciais' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar' }));
    expect(await screen.findByText(/Aguarde 7 minutos/)).toBeTruthy();
    expect(screen.getByText('Professor Um')).toBeTruthy();
  });

  it('secretário sem professores.gerir não vê o botão; com a permissão vê', async () => {
    professorSvc.listar.mockResolvedValue({ data: [professor()], total: 1 });
    contexto.user = { tipo: 'secretario', permissoes: ['professores.ver'] };
    const { unmount } = render(<ProfessoresPageContent />);
    await screen.findByText('Professor Um');
    expect(screen.queryByRole('button', { name: 'Reenviar credenciais' })).toBeNull();
    unmount();

    contexto.user = { tipo: 'secretario', permissoes: ['professores.ver', 'professores.gerir'] };
    render(<ProfessoresPageContent />);
    expect(await screen.findByRole('button', { name: 'Reenviar credenciais' })).toBeTruthy();
  });

  it('conta desativada não mostra o botão', async () => {
    professorSvc.listar.mockResolvedValue({ data: [professor({ status: 'inativo' })], total: 1 });
    render(<ProfessoresPageContent />);
    await screen.findByText('Professor Um');
    expect(screen.queryByRole('button', { name: 'Reenviar credenciais' })).toBeNull();
  });
});
