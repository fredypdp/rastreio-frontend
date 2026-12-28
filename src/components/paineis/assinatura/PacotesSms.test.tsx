// @vitest-environment jsdom
// Parte 23 do Plano 1: comprar pacote de SMS.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const api = vi.hoisted(() => ({ minha: vi.fn(), cotarPlano: vi.fn(), contratar: vi.fn() }));
vi.mock('@/lib/api', () => ({ assinaturaService: api }));
vi.mock('@/context/ModulosContext', () => ({ useModulos: () => ({ recarregar: vi.fn() }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));
vi.mock('@/components/paineis/modulosPagamento', () => ({
  usePedidosModulos: () => ({ pedidos: [], carregar: vi.fn(), atualizar: vi.fn() }),
  pedidoAberto: () => false,
  ehPedidoPendente: () => false,
  PagamentoDoPedido: () => null,
  CheckoutPagamento: ({ onConfirmar }: { onConfirmar: (m: string) => void }) => <button onClick={() => onConfirmar('REF')}>Pagar por referência</button>,
}));

import ModuloAssinaturaPainel from '../ModuloAssinaturaPainel';

const dados = (contratada: boolean) => ({
  data: {
    modulos: [{
      id: 'comunicacao', nome: 'Comunicação', cobra_por_estudante: false, tipo_preco: 'pacotes', planos: [], precos: [],
      pacotes: [{ id: 'basico', nome: 'SMS Básico', quantidade: 1000, preco_por_sms: 8.8, total: 8800 }],
      estado: { modulo: 'comunicacao', ativo: false },
    }],
    gestao_academica_contratada: contratada,
    limite: { vigente: 100, estudantes_ativos: 3, vagas_restantes: 97, anterior: 0 },
  },
});

beforeEach(() => Object.values(api).forEach((f) => f.mockReset()));
afterEach(cleanup);

describe('pacotes de SMS', () => {
  it('sem Gestão Acadêmica paga não deixa comprar', async () => {
    api.minha.mockResolvedValue(dados(false));
    render(<ModuloAssinaturaPainel modulo="comunicacao" />);
    expect(await screen.findByText('Contrate primeiro a Gestão Acadêmica')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Comprar' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('envia o pacote como plano, sem limite', async () => {
    api.minha.mockResolvedValue(dados(true));
    api.contratar.mockResolvedValue({ data: { id: 'p1' } });
    render(<ModuloAssinaturaPainel modulo="comunicacao" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Comprar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Pagar por referência' }));
    expect(api.contratar).toHaveBeenCalledWith({ modulo: 'comunicacao', plano: 'basico', limite: undefined, metodo: 'REF', telefone: undefined });
  });
});
