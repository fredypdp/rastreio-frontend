// @vitest-environment jsdom
// Parte 33 do Plano 2 (primeira entrega) e Parte 29: em /solicitacoes, CANCELAR nunca decide nada.
// Antes, o `window.prompt` cancelado ao aprovar interrupção, desvinculação ou revinculação aprovava
// o pedido na mesma.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const s = vi.hoisted(() => ({
  listarSolicitacoesStatusAcademico: vi.fn(),
  listarSolicitacoesEdicaoEstudante: vi.fn(),
  aprovarDesvinculacao: vi.fn(),
  reprovarDesvinculacao: vi.fn(),
  listarMinhasSolicitacoesStatusAcademico: vi.fn(),
  listarMinhasSolicitacoesEdicao: vi.fn(),
  solicitarInterrupcao: vi.fn(),
}));
// Parte 33: as ações estão bloqueadas em produção; o fluxo de confirmação testa-se com elas ligadas.
const estado = vi.hoisted(() => ({ ativas: true, estudante: false }));
vi.mock('@/lib/regras-em-revisao', async (original) => ({
  ...(await original<typeof import('@/lib/regras-em-revisao')>()),
  get ACOES_DE_SITUACAO_ACADEMICA_ATIVAS() { return estado.ativas; },
}));
vi.mock('@/lib/api', () => ({ academiaService: s, adminService: {}, consultasService: {}, documentosService: {}, estudanteService: s }));
vi.mock('@/lib/api/client', () => ({ formatApiError: () => 'erro', tokenStorage: {} }));
vi.mock('@/hooks/useRoutePermission', () => ({ useUserType: () => ({ isEstudante: estado.estudante, isAcademia: !estado.estudante, isAdmin: false, loading: false }) }));
vi.mock('@/context/ThemeContext', () => ({ useTheme: () => ({ theme: 'light' }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));

import Pagina from './PageContent';

const pedido = { codigo_solicitacao: 'S1', tipo: 'desvinculacao', status: 'pendente', codigo_estudante: 'E1', motivo: 'x', data_criacao: '2026-12-01' };

beforeEach(() => {
  estado.ativas = true;
  estado.estudante = false;
  Object.values(s).forEach((f) => f.mockReset());
  s.listarSolicitacoesStatusAcademico.mockResolvedValue({ solicitacoes: [pedido], data: [] });
  s.listarSolicitacoesEdicaoEstudante.mockResolvedValue({ solicitacoes: [], data: [] });
  s.aprovarDesvinculacao.mockResolvedValue({});
  s.reprovarDesvinculacao.mockResolvedValue({});
  s.listarMinhasSolicitacoesStatusAcademico.mockResolvedValue({ solicitacoes: [pedido], data: [] });
  s.listarMinhasSolicitacoesEdicao.mockResolvedValue({ solicitacoes: [], data: [] });
});
afterEach(cleanup);

async function abrirDesvinculacao() {
  const prompt = vi.spyOn(window, 'prompt');
  render(<Pagina />);
  await userEvent.click(await screen.findByRole('button', { name: /Desvinculação/ }));
  return prompt;
}

describe('/solicitacoes: decidir um pedido', () => {
  it('Cancelar na aprovação não aprova (e não usa a caixa nativa)', async () => {
    const prompt = await abrirDesvinculacao();
    await userEvent.click((await screen.findAllByRole('button', { name: /^Aprovar/ }))[0]);
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(s.aprovarDesvinculacao).not.toHaveBeenCalled();
    expect(prompt).not.toHaveBeenCalled();
  });

  it('só o botão Aprovar da subtela aprova, uma vez, com a observação escrita', async () => {
    await abrirDesvinculacao();
    await userEvent.click((await screen.findAllByRole('button', { name: /^Aprovar/ }))[0]);
    await userEvent.type(await screen.findByRole('textbox'), 'Aprovado');
    // a subtela vem antes da lista no DOM (a lista fica escondida por baixo): o botão de confirmar é o primeiro
    await userEvent.click((await screen.findAllByRole('button', { name: /^Aprovar$/ })).at(0)!);
    await waitFor(() => expect(s.aprovarDesvinculacao).toHaveBeenCalledOnce());
    expect(JSON.stringify(s.aprovarDesvinculacao.mock.calls[0])).toContain('Aprovado');
  });

  it('reprovar exige o motivo e Cancelar não reprova', async () => {
    await abrirDesvinculacao();
    await userEvent.click((await screen.findAllByRole('button', { name: /^Reprovar/ }))[0]);
    const confirmar = (await screen.findAllByRole('button', { name: /^Reprovar$/ })).at(0)!;
    expect((confirmar as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(s.reprovarDesvinculacao).not.toHaveBeenCalled();
  });
});

describe('/solicitacoes: situação acadêmica bloqueada e nomes completos (Parte 33)', () => {
  const botao = (nome: RegExp) => screen.getByRole('button', { name: nome }) as HTMLButtonElement;
  const nadaEnviado = () => [s.aprovarDesvinculacao, s.reprovarDesvinculacao, s.solicitarInterrupcao].forEach((f) => expect(f).not.toHaveBeenCalled());

  it('a constante está desligada no código publicado', async () => {
    const real = await vi.importActual<typeof import('@/lib/regras-em-revisao')>('@/lib/regras-em-revisao');
    expect(real.ACOES_DE_SITUACAO_ACADEMICA_ATIVAS).toBe(false);
  });

  it('academia: botões visíveis e sem clique, com o aviso; o pedido continua pendente', async () => {
    estado.ativas = false;
    await abrirDesvinculacao();
    await screen.findByText('S1');
    expect(botao(/^Aprovar$/).disabled).toBe(true);
    expect(botao(/^Reprovar$/).disabled).toBe(true);
    expect(screen.getByText(/temporariamente desativadas/)).toBeTruthy();
    expect(screen.getByText('pendente')).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Desvinculação acadêmica' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Interrupção do percurso acadêmico/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Revinculação acadêmica/ })).toBeTruthy();
  });

  it('a função que envia a decisão também confere a constante', async () => {
    await abrirDesvinculacao();
    await userEvent.click((await screen.findAllByRole('button', { name: /^Aprovar/ }))[0]);
    estado.ativas = false;
    await userEvent.click((await screen.findAllByRole('button', { name: /^Aprovar$/ })).at(0)!);
    nadaEnviado();
  });

  it('estudante: não cria o pedido, nem submetendo o formulário', async () => {
    estado.ativas = false;
    estado.estudante = true;
    render(<Pagina />);
    const criar = await screen.findByRole('button', { name: 'Criar solicitação' });
    expect((criar as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/temporariamente desativadas/)).toBeTruthy();
    fireEvent.submit(criar.closest('form')!);
    nadaEnviado();
  });
});
