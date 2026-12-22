// @vitest-environment jsdom
// Parte 33 do Plano 2 (primeira entrega) e Parte 29: em /solicitacoes, CANCELAR nunca decide nada.
// Antes, o `window.prompt` cancelado ao aprovar interrupção, desvinculação ou revinculação aprovava
// o pedido na mesma.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const s = vi.hoisted(() => ({
  listarSolicitacoesStatusAcademico: vi.fn(),
  listarSolicitacoesEdicaoEstudante: vi.fn(),
  aprovarDesvinculacao: vi.fn(),
  reprovarDesvinculacao: vi.fn(),
}));
vi.mock('@/lib/api', () => ({ academiaService: s, adminService: {}, consultasService: {}, documentosService: {}, estudanteService: {} }));
vi.mock('@/lib/api/client', () => ({ formatApiError: () => 'erro', tokenStorage: {} }));
vi.mock('@/hooks/useRoutePermission', () => ({ useUserType: () => ({ isEstudante: false, isAcademia: true, isAdmin: false, loading: false }) }));
vi.mock('@/context/ThemeContext', () => ({ useTheme: () => ({ theme: 'light' }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));

import Pagina from './PageContent';

const pedido = { codigo_solicitacao: 'S1', tipo: 'desvinculacao', status: 'pendente', codigo_estudante: 'E1', motivo: 'x', data_criacao: '2026-12-01' };

beforeEach(() => {
  Object.values(s).forEach((f) => f.mockReset());
  s.listarSolicitacoesStatusAcademico.mockResolvedValue({ solicitacoes: [pedido], data: [] });
  s.listarSolicitacoesEdicaoEstudante.mockResolvedValue({ solicitacoes: [], data: [] });
  s.aprovarDesvinculacao.mockResolvedValue({});
  s.reprovarDesvinculacao.mockResolvedValue({});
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
