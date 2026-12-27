// @vitest-environment jsdom
// Partes 39, 41 e 47 do Plano 2: limite só na Gestão Acadêmica e nada sem ela.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const api = vi.hoisted(() => ({ minha: vi.fn(), cotarPlano: vi.fn(), contratar: vi.fn(), cotarExcedente: vi.fn(), comprarExcedente: vi.fn() }));
vi.mock('@/lib/api', () => ({ assinaturaService: api }));
vi.mock('@/context/ModulosContext', () => ({ useModulos: () => ({ recarregar: vi.fn() }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));
vi.mock('@/components/paineis/modulosPagamento', () => ({
  usePedidosModulos: () => ({ pedidos: [], total: 0, erro: null, carregar: vi.fn(), atualizar: vi.fn() }),
  pedidoAberto: () => false,
  ehPedidoPendente: () => false,
  PagamentoDoPedido: () => null,
  CheckoutPagamento: () => null,
}));

import ModuloAssinaturaPainel from '../ModuloAssinaturaPainel';
import ExcedenteCompraPainel from '../ExcedenteCompraPainel';

const financas = {
  id: 'financas', nome: 'Finanças', cobra_por_estudante: true, tipo_preco: 'por_estudante',
  planos: [{ id: 'anual', nome: 'Anual', dias: 360, gratuito: false }], precos: [{ valor: 15 }],
  estado: { modulo: 'financas', ativo: false },
};
const dados = (contratada: boolean) => ({
  data: {
    modulos: [financas], estados: [], periodos: [], gestao_academica_contratada: contratada,
    limite: { vigente: 3000, estudantes_ativos: 3, vagas_restantes: 2997, anterior: 0 },
  },
});

beforeEach(() => Object.values(api).forEach((f) => f.mockReset()));
afterEach(cleanup);

describe('módulo complementar', () => {
  it('sem Gestão Acadêmica paga avisa, desabilita a contratação e não cota', async () => {
    api.minha.mockResolvedValue(dados(false));
    render(<ModuloAssinaturaPainel modulo="financas" />);
    expect(await screen.findByText('Contrate primeiro a Gestão Acadêmica')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Contratar plano anual' }) as HTMLButtonElement).disabled).toBe(true);
    expect(api.cotarPlano).not.toHaveBeenCalled();
  });

  it('não tem campo de limite, cota sem ele e mostra o herdado e o total com a diferença', async () => {
    api.minha.mockResolvedValue(dados(true));
    api.cotarPlano.mockResolvedValue({
      data: { modulo: 'financas', plano: 'anual', meses: 12, limite: 3000, valor_mensal: 45000, total: 540000, total_a_pagar: 540000 },
      estudantes_ativos: 3,
    });
    const { container } = render(<ModuloAssinaturaPainel modulo="financas" />);
    expect(await screen.findByText(/usa o limite da Gestão Acadêmica: 3000 estudantes/)).toBeTruthy();
    expect(container.querySelector('input')).toBeNull();
    expect(api.cotarPlano).toHaveBeenCalledWith('financas', 'anual', undefined);
  });
});

describe('excedente sem valor a pagar', () => {
  it('aumenta o limite sem pedir método de pagamento e envia o limite mostrado', async () => {
    const cotacao = {
      quantidade: 200, limite_atual: 600, limite_novo: 800, total: 0, requer_pagamento: false,
      linhas: [{ modulo: 'gestao_academica', plano: 'anual', preco_unitario: 30, quantidade: 200, quantidade_cobrada: 0, meses_restantes: 12, valor: 0 }],
    };
    api.cotarExcedente.mockResolvedValue({ data: cotacao });
    api.comprarExcedente.mockResolvedValue({ message: 'ok', sem_pagamento: true, data: cotacao });
    const aumentado = vi.fn(async () => undefined);
    render(<ExcedenteCompraPainel elegivel pedidos={[]} onPedido={vi.fn()} onRecarregarPedidos={vi.fn()} onLimiteAumentado={aumentado} />);
    await userEvent.type(screen.getByRole('spinbutton'), '200');
    await userEvent.click(screen.getByRole('button', { name: 'Calcular preço' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Aumentar o limite sem pagar' }));
    expect(api.comprarExcedente).toHaveBeenCalledWith({ quantidade: 200, limite_atual: 600, metodo: undefined, telefone: undefined });
    expect(await screen.findByText(/Limite aumentado para 800 estudantes/)).toBeTruthy();
    expect(aumentado).toHaveBeenCalledOnce();
  });
});
