// @vitest-environment jsdom
// Parte 14 do Plano 2: a configuração do provedor em etapas. Nenhum segredo vai para a URL nem para o
// armazenamento do navegador, nada é gravado antes do botão final, "← Passo anterior" recua UM passo
// (sem acrescentar histórico) e "Voltar para provedores" sai do assistente.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Simulador de navegação com PILHA de histórico: push corta o "futuro", replace troca a entrada
// atual e go(n) anda na pilha, como o navegador.
const nav = vi.hoisted(() => {
  const BASE = '/financas/configuracoes/provedor';
  const e = { pilha: [BASE], i: 0, ouvintes: new Set<() => void>() };
  const url = () => e.pilha[e.i];
  const avisar = () => e.ouvintes.forEach((f) => f());
  const push = (u: string) => { e.pilha = [...e.pilha.slice(0, e.i + 1), u]; e.i++; avisar(); };
  const replace = (u: string) => { e.pilha[e.i] = u; avisar(); };
  const go = (n: number) => { e.i = Math.max(0, Math.min(e.pilha.length - 1, e.i + n)); avisar(); };
  const reset = () => { e.pilha = [BASE]; e.i = 0; };
  return { e, url, push, replace, go, reset, router: { push, replace } };
});
vi.mock('next/navigation', async () => {
  const React = await import('react');
  return {
    useRouter: () => nav.router,
    usePathname: () => '/financas/configuracoes/provedor',
    useSearchParams: () => {
      const u = React.useSyncExternalStore((f) => { nav.e.ouvintes.add(f); return () => nav.e.ouvintes.delete(f); }, nav.url);
      return React.useMemo(() => new URLSearchParams(u.split('?')[1] ?? ''), [u]);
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
  nav.reset();
  vi.spyOn(window.history, 'go').mockImplementation((n) => nav.go(Number(n)));
  Object.values(servico).forEach((f) => f.mockReset());
  servico.listarProvedores.mockResolvedValue(catalogo);
  servico.listarCredenciais.mockResolvedValue([]);
  servico.consultarProvedor.mockResolvedValue({ contexto_tipo: 'academia', codigo_academia: 'AC0001', provedores: [] });
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const guardado = () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, nav.e.pilha]);
const continuar = () => userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
const anterior = () => userEvent.click(screen.getByRole('button', { name: /Passo anterior/ }));
const campo = (rotulo: string) => screen.getByText(`${rotulo} *`).parentElement!.querySelector('input')!;
const etapaNaUrl = () => new URLSearchParams(nav.url().split('?')[1] ?? '').get('etapa');
const etapaAtiva = () => document.querySelector('[aria-current="step"]')?.textContent ?? '';
function preencher() {
  fireEvent.change(campo('Client ID'), { target: { value: 'cliente-publico' } });
  fireEvent.change(campo('Client Secret'), { target: { value: SEGREDO } });
  fireEvent.change(campo('Método GPO'), { target: { value: 'GPO_123' } });
}
async function abrirAssistente() {
  render(<Painel />);
  await userEvent.click((await screen.findAllByRole('button', { name: 'Configurar credenciais' }))[0]);
}

describe('Provedor de pagamento em etapas', () => {
  it('cinco etapas na rota; só grava no fim; o segredo nunca sai da memória', async () => {
    servico.criarCredencial.mockResolvedValue({ id: 'c1', webhook_secret: 'whs-gerado-123' });
    await abrirAssistente();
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
    expect(etapaNaUrl()).toBe('credenciais');
    fireEvent.change(campo('Método GPO'), { target: { value: 'GPO_123' } });
    await continuar(); // webhook
    await continuar(); // revisão
    expect(etapaNaUrl()).toBe('revisao');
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

  it('a página não tem o card "Antes de configurar" nem o manual; as instruções estão na etapa "O que preparar"', async () => {
    render(<Painel />);
    await screen.findAllByRole('button', { name: 'Configurar credenciais' });
    expect(screen.queryByText('Antes de configurar as credenciais')).toBeNull();
    expect(screen.queryByText('Manual de funcionamento')).toBeNull();
    await userEvent.click(screen.getAllByRole('button', { name: 'Configurar credenciais' })[0]);
    await continuar();
    expect(etapaAtiva()).toContain('O que preparar');
    expect(document.body.textContent).toContain('aderir aos serviços');
    expect(screen.queryByText('Antes de configurar as credenciais')).toBeNull();
  });

  it('"← Passo anterior" recua UM passo, não acrescenta histórico e não sai do assistente', async () => {
    await abrirAssistente();
    expect(screen.queryByRole('button', { name: /Passo anterior/ })).toBeNull(); // 1.ª etapa: nada atrás
    await continuar();
    await continuar();
    expect(etapaAtiva()).toContain('Credenciais');
    const tamanho = nav.e.pilha.length;
    await anterior();
    expect(etapaAtiva()).toContain('O que preparar');
    expect(etapaNaUrl()).toBe('preparar');
    expect(nav.e.pilha.length).toBe(tamanho); // recuou NO histórico, não acrescentou
    await anterior();
    expect(etapaAtiva()).toContain('Provedor');
    expect(nav.url()).toBe('/financas/configuracoes/provedor'); // a 1.ª etapa é a própria página
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeTruthy(); // continua no assistente
    // e o "voltar" do navegador, depois disto, sai do assistente em vez de reentrar numa etapa
    expect(nav.e.i).toBe(0);
  });

  it('clicar no nome de uma etapa já feita faz o mesmo que "Passo anterior", mesmo várias etapas atrás', async () => {
    await abrirAssistente();
    await continuar();
    await continuar();
    preencher();
    await continuar();
    expect(etapaAtiva()).toContain('Webhook');
    // etapas à frente e a atual não são botões; só as feitas
    expect(screen.queryByRole('button', { name: /Voltar ao passo 5/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Voltar ao passo 4/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /Voltar ao passo 2: O que preparar/ }));
    expect(etapaAtiva()).toContain('O que preparar');
    expect(etapaNaUrl()).toBe('preparar');
    // depois de recuar 2, o "voltar" do navegador continua coerente: vai para a etapa 1
    window.history.go(-1);
    await waitFor(() => expect(etapaAtiva()).toContain('Provedor'));
  });

  it('um duplo clique em "Passo anterior" recua um passo só (não sai do assistente)', async () => {
    await abrirAssistente();
    await continuar();
    await continuar();
    preencher();
    await continuar();
    expect(etapaAtiva()).toContain('Webhook');
    // No navegador, history.go é ASSÍNCRONO: o segundo clique chega antes de a URL mudar.
    vi.mocked(window.history.go).mockImplementation((n) => { setTimeout(() => nav.go(Number(n)), 30); });
    const botao = screen.getByRole('button', { name: /Passo anterior/ });
    fireEvent.click(botao);
    fireEvent.click(botao);
    await waitFor(() => expect(etapaAtiva()).toContain('Credenciais'));
    await new Promise((r) => setTimeout(r, 120)); // dá tempo a uma 2.ª navegação indevida acontecer
    expect(etapaAtiva()).toContain('Credenciais'); // recuou UM passo, não dois
    expect(window.history.go).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeTruthy();
  });

  it('"Voltar para provedores" é outro botão: sai do assistente para a lista', async () => {
    await abrirAssistente();
    await continuar();
    await continuar();
    expect(screen.getByRole('button', { name: /Passo anterior/ })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Voltar para provedores/ }));
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Passo anterior/ })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Configurar credenciais' }).length).toBeGreaterThan(0);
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
    // na rotação, "Passo anterior" também recua um passo
    await anterior();
    expect(etapaAtiva()).toContain('O que acontece');
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: 'Gerar novo segredo' }));
    expect(await screen.findByText('whs-rodado-456')).toBeTruthy();
    expect(servico.rotacionarSegredoWebhook).toHaveBeenCalledOnce();
    expect(guardado()).not.toContain('whs-rodado-456');
    void within;
  });
});
