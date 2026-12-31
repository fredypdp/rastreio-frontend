// @vitest-environment jsdom
// Plano 2, Partes 39 e 41: atribuição manual de módulo complementar.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const api = vi.hoisted(() => ({ listarPedidosPagamentoManual: vi.fn(), assinaturaDaAcademia: vi.fn(), solicitarPagamentoManual: vi.fn() }));
vi.mock('@/lib/api', () => ({ modulosAdminService: api }));
vi.mock('@/hooks/useUserCookie', () => ({ useUserCookie: () => ({ user: { tipo: 'admin', admin: { role: 'fpp' } }, loading: false }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));
vi.mock('@/components/ui/subtela', () => ({ Subtela: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) => (isOpen ? <div>{children}</div> : null) }));

import PagamentosManuaisPainel from './PagamentosManuaisPainel';

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  api.listarPedidosPagamentoManual.mockResolvedValue({ data: [] });
});
afterEach(cleanup);

async function abrirAtribuicao(contratada: boolean) {
  api.assinaturaDaAcademia.mockResolvedValue({ data: { gestao_academica_contratada: contratada, limite: { vigente: 3000 } } });
  render(<PagamentosManuaisPainel />);
  await userEvent.click(await screen.findByRole('button', { name: 'Atribuir módulo pago por fora' }));
  await userEvent.click(screen.getByRole('combobox', { name: 'Módulo' }));
  await userEvent.click(screen.getByRole('option', { name: 'Finanças' }));
  const codigo = screen.getAllByRole('textbox')[1];
  await userEvent.type(codigo, 'LSU20261');
  await userEvent.tab();
}

describe('atribuição manual de Finanças', () => {
  it('sem Gestão Acadêmica paga avisa e desabilita o envio do código', async () => {
    await abrirAtribuicao(false);
    expect(await screen.findByText('Contrate primeiro a Gestão Acadêmica')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Enviar código' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('com Gestão Acadêmica não há campo de limite: mostra o herdado', async () => {
    await abrirAtribuicao(true);
    expect(await screen.findByText(/O limite é o da Gestão Acadêmica da instituição: 3000 estudantes/)).toBeTruthy();
    expect(screen.queryByText('Limite de estudantes')).toBeNull();
    expect((screen.getByRole('button', { name: 'Enviar código' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
