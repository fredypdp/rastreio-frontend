// @vitest-environment jsdom
// Regressão do ciclo infinito do secretário e da regra "a página abre primeiro, carrega depois".
//
// O navegador descarta em silêncio um cookie acima de 4096 bytes. O layout guardava o perfil
// inteiro num cookie e recarregava a página quando não o encontrava: para um secretário com muitas
// permissões, isso repetia-se sem fim. Aqui o limite é imitado e um reload() monta tudo de novo.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PainelLayout from './layout';
import { PAGINAS, paginaDe } from '@/lib/paginas';
import { secretarioPodeAbrir } from '@/lib/perfil-efetivo-regras';

// O cliente lê o endereço da API quando o módulo é carregado.
vi.hoisted(() => { process.env.NEXT_PUBLIC_API_URL = 'http://api.test'; });
const nav = vi.hoisted(() => ({ caminho: '/painel', push: (() => {}) as (p: string) => void }));
const empurradas: string[] = [];
const router = { push: (p: string) => { empurradas.push(p); }, replace: () => {} };

vi.mock('next/navigation', () => ({ usePathname: () => nav.caminho, useRouter: () => router }));
vi.mock('next/link', () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock('@/context/SidebarContext', () => ({ useSidebar: () => ({ isExpanded: true, isHovered: false }) }));
vi.mock('@/layout/AppSidebar', () => ({ default: () => <nav>barra lateral</nav> }));
vi.mock('@/layout/AppHeader', () => ({ default: () => <header>cabeçalho</header> }));
vi.mock('@/layout/Backdrop', () => ({ default: () => null }));
vi.mock('@/components/avaliacoes/AvisoAvaliacaoFinal', () => ({ default: () => null }));

const TODAS = [...new Set(PAGINAS.map((p) => p.permissao).filter((p): p is string => Boolean(p)))];
const CONJUNTOS: Record<string, string[]> = {
  nenhuma: [],
  financeiro: ['financeiro.ver', 'financeiro.gerir'],
  estudantes: ['estudantes.ver', 'estudantes.cadastrar', 'turmas.ver', 'encarregados.ver', 'notas.ver', 'faltas.ver'],
  professores: ['professores.ver', 'materias.ver', 'cursos.gerir', 'ano_letivo.gerir', 'comunicacao.ver'],
  todas: TODAS,
};

const perfilDoSecretario = (permissoes: string[]) => ({
  id: 'sec-1',
  tipo: 'secretario',
  nome: 'Maria João Sebastião',
  academia: { nivel: 'superior', nome: 'Instituto Superior Politécnico', codigo_academia: 'ISP1' },
  permissoes,
  // Como o servidor devolve desde a Parte 46: é o que fazia o cookie passar do limite.
  permissoes_detalhes: permissoes.map((chave) => ({
    chave,
    nome: `Permissão para ${chave} em nome da instituição`,
    descricao: 'Permite consultar, registar e alterar os dados da instituição de ensino nesta área.',
    grupo: 'Gestão acadêmica e financeira',
  })),
});

const pedidos: string[] = [];
let responderPerfil: () => Promise<Response>;
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
const pedidosDePerfil = () => pedidos.filter((u) => u.includes('/meu-perfil')).length;

const cookieOriginal = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
const reloadOriginal = window.location;
let recargas = 0;
let token = 0;

function montar() {
  const tela = render(<PainelLayout><p>conteúdo da página</p></PainelLayout>);
  return tela;
}

beforeEach(() => {
  pedidos.length = 0;
  empurradas.length = 0;
  recargas = 0;
  window.localStorage.clear();
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: () => cookieOriginal.get!.call(document),
    set: (v: string) => { if (v.split(';')[0].length <= 4096) cookieOriginal.set!.call(document, v); },
  });
  // Uma sessão nova em cada montagem: nada passa de um caso para o outro.
  document.cookie = `auth_token=token-${++token}; path=/`;
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    pedidos.push(String(url));
    if (String(url).includes('/meu-perfil')) return responderPerfil();
    if (String(url).includes('/modulos/ativos')) return json({ data: { codigo_academia: 'ISP1', em_demonstracao: false, modulos: [] } });
    return json({ data: [] });
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: reloadOriginal });
  delete (document as unknown as { cookie?: string }).cookie;
  document.cookie = `auth_token=; path=/; max-age=0`;
});

describe('secretário: nada de ciclo de pedidos ao perfil', () => {
  it.each(['/painel', '/perfil'])('%s abre com um só pedido, sem recarregar, mesmo com um perfil maior que um cookie', async (rota) => {
    const perfil = perfilDoSecretario(TODAS);
    expect(encodeURIComponent(JSON.stringify(perfil)).length).toBeGreaterThan(4096);
    responderPerfil = async () => json(perfil);
    nav.caminho = rota;

    let tela: ReturnType<typeof montar> | undefined;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...reloadOriginal,
        reload: () => {
          if (++recargas > 4) return;
          tela?.unmount();
          tela = montar();
        },
      },
    });
    tela = montar();

    await screen.findByText('conteúdo da página', {}, { timeout: 8000 });
    // Tempo para um ciclo se manifestar.
    await act(() => new Promise((r) => setTimeout(r, 300)));

    expect(recargas).toBe(0);
    expect(pedidosDePerfil()).toBe(1);
  }, 20000);

  it('uma falha no pedido não se repete sozinha: mostra o erro e espera pela pessoa', async () => {
    responderPerfil = async () => json({ error: 'INTERNAL_ERROR', message: 'x' }, 500);
    nav.caminho = '/painel';
    montar();

    await screen.findByText('Não foi possível carregar os seus dados', {}, { timeout: 8000 });
    await act(() => new Promise((r) => setTimeout(r, 300)));
    expect(pedidosDePerfil()).toBe(1);
    expect(empurradas).toEqual([]);
    expect(screen.queryByText('conteúdo da página')).toBeNull();

    responderPerfil = async () => json(perfilDoSecretario([]));
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await screen.findByText('conteúdo da página');
    expect(pedidosDePerfil()).toBe(2);
  }, 20000);
});

describe('a página abre primeiro, sem mostrar o que não é permitido', () => {
  it('a moldura aparece logo e o conteúdo só depois de se saber quem é', async () => {
    let responder!: (r: Response) => void;
    responderPerfil = () => new Promise<Response>((r) => { responder = r; });
    nav.caminho = '/painel';
    montar();

    expect(screen.getByText('barra lateral')).toBeTruthy();
    expect(screen.getByText('cabeçalho')).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByText('conteúdo da página')).toBeNull();

    await act(async () => { responder(json(perfilDoSecretario([]))); });
    await screen.findByText('conteúdo da página');
  });

  it('com cópia local, a navegação seguinte abre sem esperar pela rede', async () => {
    responderPerfil = async () => json(perfilDoSecretario([]));
    nav.caminho = '/painel';
    montar();
    await screen.findByText('conteúdo da página');
    cleanup();

    nav.caminho = '/perfil';
    montar();
    expect(screen.getByText('conteúdo da página')).toBeTruthy();
    expect(pedidosDePerfil()).toBe(1);
  });

  // `/testes` só existe em ambiente de testes; `/trocar-senha` fica fora do painel.
  const rotas = PAGINAS.filter((p) => p.tipos !== 'public' && p.path !== '/trocar-senha' && !p.soEmTestes).map((p) => p.path);

  it.each(Object.keys(CONJUNTOS))('todas as páginas do manifesto, secretário com as permissões "%s"', async (nome) => {
    const permissoes = CONJUNTOS[nome];
    responderPerfil = async () => json(perfilDoSecretario(permissoes));
    nav.caminho = '/painel';
    const tela = montar();
    await screen.findByText('conteúdo da página');

    for (const rota of rotas) {
      empurradas.length = 0;
      nav.caminho = rota.replace(/\[[^\]]+\]/g, 'x');
      tela.rerender(<PainelLayout><p>{`conteúdo de ${rota}`}</p></PainelLayout>);
      // O secretário é, para a interface, do tipo `academia`.
      const tipos = paginaDe(nav.caminho)!.tipos;
      const podeAbrir = (tipos === 'authenticated' || (Array.isArray(tipos) && tipos.includes('academia')))
        && secretarioPodeAbrir(nav.caminho, permissoes);
      if (podeAbrir) {
        expect(screen.queryByText(`conteúdo de ${rota}`), `${nome}: ${rota}`).toBeTruthy();
      } else {
        expect(screen.queryByText(`conteúdo de ${rota}`), `${nome}: ${rota} não devia abrir`).toBeNull();
        await waitFor(() => expect(empurradas.length, `${nome}: ${rota}`).toBe(1));
      }
    }
    expect(pedidosDePerfil()).toBe(1);
  }, 60000);
});
