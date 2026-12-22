// @vitest-environment jsdom
// Parte 14 do Plano 2: a configuração do provedor em etapas. Nenhum segredo vai para a URL nem para o
// armazenamento do navegador, e nada é gravado antes do botão final.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const nav = vi.hoisted(() => {
  const estado = { url: '/financas/configuracoes/provedor', historico: [] as string[], ouvintes: new Set<() => void>() };
  const ir = (u: string) => { estado.url = u; estado.historico.push(u); estado.ouvintes.forEach((f) => f()); };
  return { estado, router: { push: ir, replace: ir } };
});
vi.mock('next/navigation', async () => {
  const React = await import('react');
  return {
    useRouter: () => nav.router,
    usePathname: () => '/financas/configuracoes/provedor',
    useSearchParams: () => {
      const url = React.useSyncExternalStore((f) => { nav.estado.ouvintes.add(f); return () => nav.estado.ouvintes.delete(f); }, () => nav.estado.url);
      return React.useMemo(() => new URLSearchParams(url.split('?')[1] ?? ''), [url]);
    },
  };
});

const servico = vi.hoisted(() => ({
  listarProvedores: vi.fn(), consultarProvedor: vi.fn(), definirProvedor: vi.fn(), listarCredenciais: vi.fn(),
  criarCredencial: vi.fn(), atualizarCredencial: vi.fn(), removerCredencial: vi.fn(),
  consultarSegredoWebhook: vi.fn(), rotacionarSegredoWebhook: vi.fn(),
}));
vi.mock('@/lib/api', async () => {
  const { useApi } = await vi.importActual<typeof import('@/hooks/useApi')>('@/hooks/useApi');
  return { ApiError: class extends Error {}, financeiroService: servico, consultasService: { listarAcademias: vi.fn() }, useApi };
});
const utilizador = vi.hoisted(() => ({ user: { tipo: 'academia', academia: { codigo_academia: 'AC0001' } }, isAdmin: false, isAcademia: true, loading: false }));
vi.mock('@/hooks/useRoutePermission', () => ({ useUserType: () => utilizador }));

import Painel from './ProvedorPagamentoPainel';

const SEGREDO = 'segredo-do-cliente-9f8e7d';
const catalogo = [{
  id: 'APPYPAY', nome: 'AppyPay', metodos: ['REF'], usa_segredo_webhook: true, cabecalho_webhook: 'X-Spuri-Webhook-Secret',
  campos_credenciais: [{ chave: 'client_id', rotulo: 'Client ID', obrigatorio: true, secreto: false }, { chave: 'client_secret', rotulo: 'Client Secret', obrigatorio: true, secreto: true }, { chave: 'gpo_method', rotulo: 'Método GPO', obrigatorio: true, secreto: false, prefixo: 'GPO_' }],
}];

beforeEach(() => {
  nav.estado.url = '/financas/configuracoes/provedor';
  nav.estado.historico = [];
  Object.values(servico).forEach((f) => f.mockReset());
  servico.listarProvedores.mockResolvedValue(catalogo);
  servico.listarCredenciais.mockResolvedValue([]);
  servico.consultarProvedor.mockResolvedValue({ contexto_tipo: 'academia', codigo_academia: 'AC0001', provedores: [] });
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(cleanup);

const guardado = () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, nav.estado.historico]);
const continuar = () => userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
const campo = (rotulo: string) => screen.getByText(`${rotulo} *`).parentElement!.querySelector('input')!;

describe('Provedor de pagamento em etapas', () => {
  it('cinco etapas na rota; só grava no fim; o segredo nunca sai da memória', async () => {
    servico.criarCredencial.mockResolvedValue({ id: 'c1', webhook_secret: 'whs-gerado-123' });
    render(<Painel />);
    await userEvent.click((await screen.findAllByRole('button', { name: 'Configurar credenciais' }))[0]);
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(5);
    await continuar(); // provedor -> preparar
    await continuar(); // preparar -> credenciais
    await continuar(); // campos vazios: não avança
    expect(screen.getAllByText('Campo obrigatório.').length).toBeGreaterThan(0);
    fireEvent.change(campo('Client ID'), { target: { value: 'cliente-publico' } });
    fireEvent.change(campo('Client Secret'), { target: { value: SEGREDO } });
    fireEvent.change(campo('Método GPO'), { target: { value: 'sem-prefixo' } });
    await continuar(); // prefixo errado: não avança, avisa na própria etapa
    expect(screen.getByText('Deve começar por GPO_.')).toBeTruthy();
    expect(nav.estado.url).toContain('etapa=credenciais');
    fireEvent.change(campo('Método GPO'), { target: { value: 'GPO_123' } });
    await continuar(); // webhook
    await continuar(); // revisão
    expect(nav.estado.url).toContain('etapa=revisao');
    expect(document.body.textContent).toContain('Preenchido (não é mostrado)');
    expect(document.body.textContent).not.toContain(SEGREDO);
    expect(servico.criarCredencial).not.toHaveBeenCalled();
    expect(guardado()).not.toContain(SEGREDO);

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(servico.criarCredencial).toHaveBeenCalledOnce());
    expect(servico.criarCredencial.mock.calls[0][0].credenciais.client_secret).toBe(SEGREDO);
    expect(await screen.findByText('whs-gerado-123')).toBeTruthy();
    expect(guardado()).not.toContain(SEGREDO);
    expect(guardado()).not.toContain('whs-gerado-123');
    expect(servico.definirProvedor).not.toHaveBeenCalled();
  });

  it('rotação: exige ciência, só gera no botão final e o segredo novo não é guardado', async () => {
    servico.listarCredenciais.mockResolvedValue([{ id: 'c1', provedor: 'APPYPAY', contexto_tipo: 'academia', codigo_academia: 'AC0001', ambiente: 'test', ativo: true, credenciais_mascaradas: {}, updated_at: '2026-01-01T00:00:00Z' }]);
    servico.rotacionarSegredoWebhook.mockResolvedValue({ webhook_secret: 'whs-rodado-456' });
    render(<Painel />);
    await userEvent.click(await screen.findByRole('button', { name: 'Rotacionar' }));
    await continuar();
    expect(screen.queryByRole('button', { name: 'Gerar novo segredo' })).toBeNull();
    await userEvent.click(screen.getByRole('checkbox'));
    await continuar();
    expect(servico.rotacionarSegredoWebhook).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Gerar novo segredo' }));
    expect(await screen.findByText('whs-rodado-456')).toBeTruthy();
    expect(servico.rotacionarSegredoWebhook).toHaveBeenCalledOnce();
    expect(guardado()).not.toContain('whs-rodado-456');
  });
});
