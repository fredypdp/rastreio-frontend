// @vitest-environment jsdom
// Parte 29 do Plano 2: testes das páginas de assinatura (tela principal, subtelas e página do módulo).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const api = vi.hoisted(() => ({ minha: vi.fn(), ativarDemonstracao: vi.fn(), cotarPlano: vi.fn(), contratar: vi.fn() }));
vi.mock('@/lib/api', () => ({ assinaturaService: api }));
vi.mock('@/context/ModulosContext', () => ({ useModulos: () => ({ recarregar: vi.fn() }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: ({ pageTitle }: { pageTitle: string }) => <p>{pageTitle}</p> }));
vi.mock('@/components/paineis/modulosPagamento', () => ({
  usePedidosModulos: () => ({ pedidos: [], total: 0, erro: null, carregar: vi.fn(), atualizar: vi.fn() }),
  pedidoAberto: () => false,
  ehPedidoPendente: () => false,
  PagamentoDoPedido: () => null,
  CheckoutPagamento: () => null,
}));

import MinhaAssinaturaPainel from '../MinhaAssinaturaPainel';
import ModuloAssinaturaPainel from '../ModuloAssinaturaPainel';
import AssinaturaHistoricoPainel from './AssinaturaHistoricoPainel';

const modulo = { id: 'gestao_academica', nome: 'Gestão Académica', cobra_por_estudante: false, tipo_preco: 'planos', planos: [], estado: { modulo: 'gestao_academica', ativo: false } };
const dados = (extra: object = {}) => ({
  data: {
    modulos: [modulo],
    estados: [modulo.estado],
    periodos: [],
    limite: { vigente: 0, estudantes_ativos: 3, vagas_restantes: 0, anterior: 0 },
    demonstracao: { disponivel: true, ja_usada: false },
    ...extra,
  },
});

beforeEach(() => Object.values(api).forEach((f) => f.mockReset()));
afterEach(cleanup);

describe('/assinatura', () => {
  it('cada módulo é um link para a página dele e as quatro subtelas são botões', async () => {
    api.minha.mockResolvedValue(dados());
    render(<MinhaAssinaturaPainel />);
    const cartao = await screen.findByRole('link', { name: 'Gestão Académica: abrir a página do módulo' });
    expect(cartao.getAttribute('href')).toBe('/assinatura/gestao_academica');
    const destinos = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    for (const sub of ['regras-de-cobranca', 'excedente', 'historico', 'pedidos']) expect(destinos).toContain(`/assinatura/${sub}`);
  });

  it('o botão da demonstração segue o servidor', async () => {
    api.minha.mockResolvedValue(dados({ demonstracao: { disponivel: false, ja_usada: false } }));
    render(<MinhaAssinaturaPainel />);
    await screen.findByText('Limite de estudantes');
    expect(screen.queryByRole('button', { name: 'Começar a demonstração' })).toBeNull();
  });

  it('começar a demonstração chama o servidor uma vez e recarrega', async () => {
    api.minha.mockResolvedValue(dados());
    api.ativarDemonstracao.mockResolvedValue({ message: 'ativada' });
    render(<MinhaAssinaturaPainel />);
    await userEvent.click(await screen.findByRole('button', { name: 'Começar a demonstração' }));
    expect(api.ativarDemonstracao).toHaveBeenCalledOnce();
    await waitFor(() => expect(api.minha.mock.calls.length).toBeGreaterThanOrEqual(2));
  });
});

describe('subtelas e página do módulo', () => {
  it('histórico vazio explica o que fazer e tem "Voltar para assinatura"', async () => {
    api.minha.mockResolvedValue(dados());
    render(<AssinaturaHistoricoPainel />);
    expect(await screen.findByText(/Ainda não há períodos/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /Voltar para assinatura/ }).getAttribute('href')).toBe('/assinatura');
  });

  it('a página do módulo tem o título "Assinatura — Módulo de {nome}"', async () => {
    api.minha.mockResolvedValue(dados());
    render(<ModuloAssinaturaPainel modulo="gestao_academica" />);
    expect(await screen.findByText('Assinatura — Módulo de Gestão Académica')).toBeTruthy();
  });

  it('módulo inexistente não consulta o servidor', () => {
    render(<ModuloAssinaturaPainel modulo="inventado" />);
    expect(screen.getByText('Este módulo não existe.')).toBeTruthy();
    expect(api.minha).not.toHaveBeenCalled();
  });
});
