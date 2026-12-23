// Testes-guarda do manifesto único de páginas (Parte 14 do Plano de Atualizações 2).
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import contrato from './permissoes-contrato.json';
import { PAGINAS, ITENS_DA_BARRA, montarBarra, visivelNaBarra, paginaDe, moduloDaPagina, permissaoDaPaginaManifesto, secretarioPodeAbrirPagina, type ContextoDaBarra } from './paginas';
import { checkRoutePermission } from './route-guards';
import type { UserType } from '@/types/api';

function paginasDoApp(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const full = path.join(dir, f);
    if (statSync(full).isDirectory()) paginasDoApp(full, out);
    else if (f === 'page.tsx') out.push(full);
  }
  return out;
}

// /…/(grupo)/x/page.tsx → /x ; src/app/page.tsx → /
const rotasDoApp = paginasDoApp('src/app').map((f) => f.replace(/^src\/app/, '').replace(/\/page\.tsx$/, '').replace(/\/\([^/]*\)/g, '') || '/');

const PERMISSOES_TODAS = contrato.chaves;

describe('manifesto de páginas: cobertura', () => {
  it('todo page.tsx tem entrada no manifesto', () => {
    const semEntrada = rotasDoApp.filter((r) => !PAGINAS.some((p) => p.path === r));
    expect(semEntrada).toEqual([]);
  });

  it('não há caminho repetido', () => {
    const vistos = new Set<string>();
    const repetidos = PAGINAS.map((p) => p.path).filter((p) => (vistos.has(p) ? true : (vistos.add(p), false)));
    expect(repetidos).toEqual([]);
  });

  it('toda permissão citada existe no catálogo de permissões do back-end', () => {
    const inexistentes = PAGINAS.filter((p) => p.permissao && !PERMISSOES_TODAS.includes(p.permissao)).map((p) => `${p.path}: ${p.permissao}`);
    expect(inexistentes).toEqual([]);
  });

  it('todo item da barra citado existe e as páginas de um item não misturam link direto e subitens', () => {
    const nomes = new Set(ITENS_DA_BARRA.map((i) => i.nome));
    const desconhecidos = PAGINAS.filter((p) => p.barra && !nomes.has(p.barra.item)).map((p) => p.path);
    expect(desconhecidos).toEqual([]);
    for (const item of ITENS_DA_BARRA) {
      const doItem = PAGINAS.filter((p) => p.barra?.item === item.nome);
      const comSub = doItem.filter((p) => p.barra?.subitem).length;
      expect(comSub === 0 || comSub === doItem.length, `item ${item.nome} mistura link direto e subitens`).toBe(true);
    }
  });
});

// ─────────────────────────── perfis de teste ───────────────────────────

interface Perfil extends ContextoDaBarra { nome: string }
const base = { emTestes: false } as const;
const academia = (nivel: string, nivelEscolar: string | null) => ({ nivel, nivelEscolar });
const PERFIS: Perfil[] = [
  { nome: 'admin fpp', tipo: 'admin', tipoReal: 'admin', papelAdmin: 'fpp', ...base },
  { nome: 'admin adm', tipo: 'admin', tipoReal: 'admin', papelAdmin: 'adm', ...base },
  { nome: 'admin gerente', tipo: 'admin', tipoReal: 'admin', papelAdmin: 'gerente', ...base },
  { nome: 'academia superior', tipo: 'academia', tipoReal: 'academia', ...academia('superior', null), ...base },
  { nome: 'academia fundamental', tipo: 'academia', tipoReal: 'academia', ...academia('escola', 'fundamental'), ...base },
  { nome: 'academia misto', tipo: 'academia', tipoReal: 'academia', ...academia('escola', 'misto'), ...base },
  { nome: 'secretário com tudo', tipo: 'academia', tipoReal: 'secretario', permissoes: PERMISSOES_TODAS, ...academia('superior', null), ...base },
  { nome: 'secretário sem nada', tipo: 'academia', tipoReal: 'secretario', permissoes: [], ...academia('superior', null), ...base },
  { nome: 'estudante', tipo: 'estudante', tipoReal: 'estudante', ...academia('superior', null), ...base },
  { nome: 'encarregado com educando', tipo: 'estudante', tipoReal: 'encarregado', ...academia('escola', 'medio'), ...base },
  { nome: 'encarregado sem educando', tipo: 'encarregado', tipoReal: 'encarregado', ...base },
  { nome: 'professor', tipo: 'professor', tipoReal: 'professor', ...base },
];

const concreto = (p: string) => p.replace(/\[[^\]]+\]/g, 'abc');
const caminhosDaBarra = (ctx: ContextoDaBarra) => montarBarra(ctx).flatMap((i) => (i.subItems ? i.subItems.map((s) => s.path) : i.path ? [i.path] : []));

describe('barra lateral e guard concordam', () => {
  for (const perfil of PERFIS) {
    it(`${perfil.nome}: nenhum item da barra leva a um bloqueio do guard`, () => {
      const bloqueados = caminhosDaBarra(perfil).filter(
        (caminho) => !checkRoutePermission(caminho, perfil.tipo as UserType, true, false, { tipoReal: perfil.tipoReal, permissoes: perfil.permissoes }).allowed
      );
      expect(bloqueados).toEqual([]);
    });
  }

  it('o secretário só vê na barra o que a permissão dele abre', () => {
    const sem = caminhosDaBarra(PERFIS.find((p) => p.nome === 'secretário sem nada')!);
    expect(sem).not.toContain('/gerenciamento/materias-disciplinares');
    expect(sem).not.toContain('/estudantes');
    expect(sem).not.toContain('/assinatura');
    expect(sem).not.toContain('/secretarios');
    const com = caminhosDaBarra(PERFIS.find((p) => p.nome === 'secretário com tudo')!);
    expect(com).toContain('/gerenciamento/materias-disciplinares');
    expect(com).toContain('/estudantes');
    expect(com).not.toContain('/assinatura'); // o secretário nunca contrata
    expect(com).not.toContain('/secretarios');
  });

  it('professor e encarregado (sem educando) só veem a própria área, o perfil e a segurança', () => {
    expect(caminhosDaBarra(PERFIS.find((p) => p.nome === 'professor')!).sort()).toEqual(['/configuracoes/seguranca', '/perfil', '/professor']);
    expect(caminhosDaBarra(PERFIS.find((p) => p.nome === 'encarregado sem educando')!).sort()).toEqual(['/configuracoes/seguranca', '/encarregado', '/perfil']);
  });

  it('ensino fundamental não tem Cursos; só fundamental e misto têm Anos acadêmicos', () => {
    expect(caminhosDaBarra(PERFIS.find((p) => p.nome === 'academia fundamental')!)).not.toContain('/gerenciamento/cursos');
    expect(caminhosDaBarra(PERFIS.find((p) => p.nome === 'academia fundamental')!)).toContain('/configuracoes/anos-academicos');
    expect(caminhosDaBarra(PERFIS.find((p) => p.nome === 'academia superior')!)).toContain('/gerenciamento/cursos');
    expect(caminhosDaBarra(PERFIS.find((p) => p.nome === 'academia superior')!)).not.toContain('/configuracoes/anos-academicos');
  });

  it('Auditoria e Configurações > Sistema respeitam o papel do administrador', () => {
    const fpp = caminhosDaBarra(PERFIS[0]);
    const adm = caminhosDaBarra(PERFIS[1]);
    const gerente = caminhosDaBarra(PERFIS[2]);
    expect(fpp).toContain('/auditoria');
    expect(adm).toContain('/auditoria');
    expect(gerente).not.toContain('/auditoria');
    expect(adm).toContain('/configuracoes/sistema');
    expect(gerente).not.toContain('/configuracoes/sistema');
    expect(adm).not.toContain('/facturacao');
    expect(fpp).toContain('/facturacao');
  });

  it('/testes só aparece em ambiente de teste', () => {
    const ac = PERFIS.find((p) => p.nome === 'academia superior')!;
    expect(caminhosDaBarra(ac)).not.toContain('/testes');
    expect(caminhosDaBarra({ ...ac, emTestes: true })).toContain('/testes');
  });
});

describe('estados do módulo na barra', () => {
  const ac = PERFIS.find((p) => p.nome === 'academia superior')!;
  const com = (situacao: Record<string, 'ativo' | 'consulta' | 'oculto'>) => (m: string) => situacao[m] as never;

  it('módulo oculto some da barra; em consulta continua; ativo continua', () => {
    const oculto = caminhosDaBarra({ ...ac, situacaoDoModulo: com({ gestao_academica: 'oculto', financas: 'consulta', facturacao: 'ativo' }) });
    expect(oculto).not.toContain('/estudantes');
    expect(oculto).not.toContain('/gerenciamento/turmas');
    expect(oculto).toContain('/financas/pagamentos');
    expect(oculto).toContain('/facturacao');
    expect(oculto).toContain('/assinatura'); // a assinatura SEMPRE aparece
    expect(oculto).toContain('/painel');
  });

  it('sem resposta do servidor (carregando ou erro) nada é escondido', () => {
    const todos = caminhosDaBarra(ac);
    const semResposta = caminhosDaBarra({ ...ac, situacaoDoModulo: () => undefined });
    expect(semResposta).toEqual(todos);
  });

  it('administrador não é afetado pela situação dos módulos', () => {
    const fpp = PERFIS[0];
    const tudoOculto = caminhosDaBarra({ ...fpp, situacaoDoModulo: () => 'oculto' });
    expect(tudoOculto).toEqual(caminhosDaBarra(fpp));
  });
});

describe('regras herdadas pelas páginas filhas', () => {
  it('módulo e permissão vêm da página-pai quando a filha não os define', () => {
    expect(moduloDaPagina('/estudantes/qualquer-coisa')).toBe('gestao_academica');
    expect(permissaoDaPaginaManifesto('/estudantes/qualquer-coisa')).toBe('estudantes.ver');
    expect(permissaoDaPaginaManifesto('/estudantes/cadastrar')).toBe('estudantes.cadastrar');
    expect(moduloDaPagina('/financas/pagamentos/mensalidades')).toBe('financas');
    expect(moduloDaPagina('/servicos-extras/atividades/criar')).toBe('servicos');
    expect(moduloDaPagina('/painel')).toBeNull();
    expect(moduloDaPagina('/assinatura')).toBeNull();
  });

  it('lançar nota e falta é só do professor (Plano 2, Parte 2): a academia e o secretário não têm página de lançamento', () => {
    // As páginas de lançamento da academia deixaram de existir; o professor lança em /professor.
    expect(PAGINAS.some((p) => p.path === '/notas/lancar' || p.path === '/faltas/lancar')).toBe(false);
    expect(paginaDe('/notas/lancar')).toBeNull();
    expect(paginaDe('/faltas/lancar')).toBeNull();
    expect(paginaDe('/professor')?.tipos).toEqual(['professor']);
    // A planilha de lançamento em massa passou da academia para o professor.
    expect(paginaDe('/professor/lancar-notas')?.tipos).toEqual(['professor']);
    expect(paginaDe('/professor/lancar-faltas')?.tipos).toEqual(['professor']);
    expect(secretarioPodeAbrirPagina('/assinatura/pedidos', PERMISSOES_TODAS)).toBe(false);
    expect(secretarioPodeAbrirPagina('/financas/configuracoes/provedor', PERMISSOES_TODAS)).toBe(false);
  });

  it('rota dinâmica resolve para a entrada certa', () => {
    expect(paginaDe('/servicos-extras/atividades/editar/123')?.path).toBe('/servicos-extras/atividades/editar/[id]');
    expect(paginaDe('/assinatura/gestao_academica')?.path).toBe('/assinatura/[modulo]');
    expect(paginaDe('/assinatura/excedente')?.path).toBe('/assinatura/excedente');
  });
});

describe('guard: o que faltava', () => {
  it('páginas que antes caíam em "qualquer autenticado" agora têm dono', () => {
    const permitido = (p: string, t: UserType) => checkRoutePermission(p, t, true, false, { tipoReal: t }).allowed;
    expect(permitido('/estudantes/cadastrar', 'estudante')).toBe(false);
    expect(permitido('/administradores', 'academia')).toBe(false);
    expect(permitido('/auditoria', 'estudante')).toBe(false);
    expect(permitido('/gerenciamento/sumarios', 'estudante')).toBe(false);
    expect(permitido('/modulos/precos', 'academia')).toBe(false);
    expect(permitido('/servicos-extras/atividades/criar', 'estudante')).toBe(false);
  });

  it('o secretário sem permissão é barrado pelo guard (antes só a barra o escondia)', () => {
    const r = checkRoutePermission('/estudantes', 'academia', true, false, { tipoReal: 'secretario', permissoes: [] });
    expect(r.allowed).toBe(false);
    expect(r.redirectTo).toBe('/painel');
    expect(checkRoutePermission('/estudantes', 'academia', true, false, { tipoReal: 'secretario', permissoes: ['estudantes.ver'] }).allowed).toBe(true);
  });

  it('visivelNaBarra: página sem item na barra nunca aparece', () => {
    const p = paginaDe('/estudantes/xyz');
    expect(p).toBeNull();
    expect(visivelNaBarra(paginaDe('/trocar-senha')!, { ...PERFIS[3] })).toBe(false);
    expect(concreto('/a/[b]')).toBe('/a/abc');
  });
});

describe('barra agrupada por contexto', () => {
  const grupos = (nome: string) => montarBarra(PERFIS.find((p) => p.nome === nome)!);
  const item = (perfil: string, nome: string) => grupos(perfil).find((i) => i.nome === nome);
  const caminhos = (perfil: string, nome: string) => item(perfil, nome)?.subItems?.map((s) => s.path);

  it('a configuração de cada assunto fica no grupo do assunto, não em Configurações', () => {
    expect(caminhos('academia superior', 'Estudantes')).toContain('/configuracoes/matricula');
    expect(caminhos('academia superior', 'Estudantes')).toContain('/solicitacoes');
    expect(item('academia superior', 'Notas')?.path).toBe('/notas');
    expect(caminhos('academia superior', 'Faltas')).toEqual(['/faltas', '/faltas/configuracoes']);
    expect(caminhos('academia superior', 'Avaliações')).toContain('/avaliacoes/guia-avaliacao-final');
    expect(caminhos('academia superior', 'Configurações')).toEqual(['/configuracoes/personalizar', '/configuracoes/seguranca']);
  });

  it('um único subitem visível vira link direto, com um nome que se entende', () => {
    expect(item('academia superior', 'Turmas')?.path).toBe('/gerenciamento/turmas');
    expect(item('estudante', 'Solicitações')?.path).toBe('/solicitacoes');
    expect(item('estudante', 'Notas')?.path).toBe('/notas');
  });
});

describe('o administrador não vê nem abre páginas que o recusam', () => {
  const ADMIN_FPP: ContextoDaBarra = { tipo: 'admin', tipoReal: 'admin', papelAdmin: 'fpp', emTestes: false };
  const GESTAO_DE_COBRANCAS = ['/financas/gestao-cobrancas', '/financas/gestao-cobrancas/anular-mensalidade', '/financas/gestao-cobrancas/reativar-mensalidade', '/financas/gestao-cobrancas/cancelar-cobranca'];

  it('Gestão de Cobranças é só da academia: fora da barra e do acesso do administrador', () => {
    const barra = montarBarra(ADMIN_FPP);
    const subitens = barra.flatMap((i) => [i.nome, ...(i.subItems ?? []).map((s) => s.name)]);
    expect(subitens).not.toContain('Gestão de Cobranças');
    for (const caminho of GESTAO_DE_COBRANCAS) {
      expect(paginaDe(caminho)?.tipos, caminho).toEqual(['academia']);
      expect(checkRoutePermission(caminho, 'admin', true, false, { tipoReal: 'admin' }).allowed, caminho).toBe(false);
      expect(checkRoutePermission(caminho, 'academia', true, false, { tipoReal: 'academia' }).allowed, caminho).toBe(true);
    }
  });

  // Regra de produto: um utilizador não deve nem saber que existe uma página que não é para o seu tipo.
  // O manifesto (`tipos`) tem de coincidir com o que a própria tela decide; antes, a barra mostrava ao
  // administrador uma página cuja tela respondia "acesso negado". Heurística sobre o código da tela:
  // se, para uma página listada ao administrador, a tela (ou o painel que ela usa) diz que o recusa, falha.
  it('nenhuma página listada ao administrador tem uma tela que o recusa', () => {
    const RECUSA = [/indisponível para o admin/i, /(?<!!)isFpp\)\s*return\s*<UnauthorizedAccess/, /pertence a cada academia/i, /exclusiv[ao]s? (?:de|para|das) academias?\b/i];
    // sem comentários: só o código e os textos que o utilizador vê contam
    const lerArq = (f: string) => { try { return readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1'); } catch { return ''; } };
    const arquivosDaPagina = (caminho: string): string[] => {
      const base = paginasDoApp('src/app').find((f) => f.replace(/^src\/app/, '').replace(/\/page\.tsx$/, '').replace(/\/\([^/]*\)/g, '') === caminho);
      if (!base) return [];
      const dir = path.dirname(base);
      const arquivos = [base, path.join(dir, 'PageContent.tsx')];
      const imports = (lerArq(base) + lerArq(path.join(dir, 'PageContent.tsx'))).matchAll(/from\s+["']@\/components\/([^"']+)["']/g);
      for (const m of imports) arquivos.push(`src/components/${m[1]}.tsx`);
      return arquivos;
    };
    const culpadas = PAGINAS.filter((p) => Array.isArray(p.tipos) && p.tipos.includes('admin') && !p.path.includes('['))
      .filter((p) => arquivosDaPagina(p.path).some((f) => RECUSA.some((r) => r.test(lerArq(f)))))
      .map((p) => p.path);
    expect(culpadas).toEqual([]);
  });
});
