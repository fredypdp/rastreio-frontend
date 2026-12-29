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
/** Parte 36: a Intelize é a primeira da lista; os testes do assistente escolhem a AppyPay. */
async function abrirPagina() {
  render(<Painel />);
  await userEvent.click(await screen.findByRole('tab', { name: /AppyPay/ }));
}
async function abrirAssistente() {
  await abrirPagina();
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
    await abrirPagina();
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

// ── Parte 36: ordem dos provedores, passo a passo em cartões e texto da Intelize ──

// Cópia do plano (Parte 36). Não editar: o texto mostrado tem de ser igual, caractere a caractere.
const TEXTO_DA_INTELIZE_COMO_ADERIR = `1- Para esses dois meios de pagamento, os serviços seriam os pagamentos por sector(Referências) e o GPO(express).
2-Ambas soluções têm um custo de 0,004 pelo valor transacionado mensalmente.
3-Requisitos necessários:
Alvará comercial
Certidão comercial
BI do proprietário/representante legal.
NIF da empresa.
*Conta bancária empresa e não particular.
4-O passo a passo:
4.1 O cliente envia a documentação solicitada para a Intelize e nós mandamos os contratos para que vocês assinem e mandem de volta para nós.
4.2 O cliente vai ao banco e informa que quer passar a utilizar os serviços referidos anteriormente e lá mesmo no banco vai preencher 2 formulários(1 para cada serviço),conforme a orientação do gestor de conta e vai informar ao banco que o Facilitador tecnológico para pagamentos ou o PST, será a Intelize.
4.3 Uma vez preenchidos os formulários, o banco dará seguimento ao processo, enviando uma carta à Emis solicitando estes serviços pela empresa sua cliente.
Depois disso, o cliente só vai aguardar que lhe sejam disponibilizadas as credenciais (o que leva em média de 1-3 meses).`;

const TEXTO_DA_INTELIZE_CREDENCIAIS = `As credenciais são sempre enviadas pela Emis, o nosso trabalho é apenas pegar as credenciais fazer a devida parametrização para que vcs estejam cadastrados no multicaixa express ou que apareçam como entidade.`;

const paypay = { id: 'PAYPAY', nome: 'PayPay', metodos: ['REF'], usa_segredo_webhook: false, webhooks: ['/webhooks/paypay/notificacoes'], campos_credenciais: [] };
const textoDaIntelize = () => Array.from(document.querySelectorAll('[data-texto="intelize"]')).map((n) => n.textContent).join('\n');

describe('Parte 36: página de provedores', () => {
  beforeEach(() => {
    servico.listarProvedores.mockResolvedValue([...catalogo, paypay]);
    servico.consultarProvedor.mockResolvedValue({
      contexto_tipo: 'academia', codigo_academia: 'AC0001',
      provedores: [...catalogo, paypay].map((p) => ({ ...p, ativo: false, credenciais_configuradas: true, cobrancas_pendentes: 0 })),
    });
  });

  it('ordem Intelize, AppyPay, PayPay nas abas e na etapa "Provedor"', async () => {
    render(<Painel />);
    await screen.findByRole('tab', { name: /PayPay/ });
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['IntelizeEm preparação', 'AppyPay', 'PayPay']);
    await userEvent.click(screen.getByRole('tab', { name: /AppyPay/ }));
    await userEvent.click(screen.getAllByRole('button', { name: 'Configurar credenciais' })[0]);
    const opcoes = screen.getAllByRole('radio').map((r) => r.closest('label')!.textContent!);
    expect(opcoes.map((t) => ['Intelize', 'AppyPay', 'PayPay'].find((n) => t.startsWith(n)))).toEqual(['Intelize', 'AppyPay', 'PayPay']);
  });

  it('a Intelize mostra o texto dela sem mudar nada, sem configurar credenciais nem ativar', async () => {
    render(<Painel />);
    await screen.findByText('Integração em preparação');
    expect(textoDaIntelize()).toBe(`${TEXTO_DA_INTELIZE_COMO_ADERIR}\n${TEXTO_DA_INTELIZE_CREDENCIAIS}`);
    expect(screen.getByText('Texto da Intelize: como aderir')).toBeTruthy();
    expect(screen.getByText('Texto da Intelize: quem envia as credenciais')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Configurar credenciais' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Definir como/ })).toBeNull();
    expect(document.querySelectorAll('[data-cartao="conferencia"]')).toHaveLength(1);
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
  });

  it('na etapa "Provedor" a Intelize só leva ao passo a passo: não há credenciais nem "Salvar"', async () => {
    await abrirAssistente();
    await userEvent.click(screen.getByRole('radio', { name: /Intelize/ }));
    await continuar();
    expect(etapaAtiva()).toContain('O que preparar');
    expect(textoDaIntelize()).toBe(`${TEXTO_DA_INTELIZE_COMO_ADERIR}\n${TEXTO_DA_INTELIZE_CREDENCIAIS}`);
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Concluir' }));
    expect(screen.queryByRole('button', { name: 'Concluir' })).toBeNull();
    expect(servico.criarCredencial).not.toHaveBeenCalled();
    expect(servico.definirProvedor).not.toHaveBeenCalled();
  });

  it('AppyPay e PayPay em cartões numerados, com um cartão de conferência', async () => {
    await abrirAssistente();
    await continuar();
    let cartoes = document.querySelectorAll('[data-cartao]');
    expect(Array.from(cartoes).map((c) => c.querySelector('span')!.textContent)).toEqual(['1', '2', '3', '4']);
    expect(cartoes[0].getAttribute('data-cartao')).toBe('conferencia');
    expect(document.body.textContent).toContain('A AppyPay tem parceria com o BAI (GPO)');
    await anterior();
    await userEvent.click(screen.getByRole('radio', { name: /PayPay/ }));
    await continuar();
    cartoes = document.querySelectorAll('[data-cartao]');
    expect(cartoes).toHaveLength(3);
    expect(document.body.textContent).not.toContain('AppyPay tem parceria');
    expect(document.querySelector('[data-texto="intelize"]')).toBeNull();
  });
});
