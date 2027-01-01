// src/lib/paginas.ts
//
// MANIFESTO ÚNICO DE PÁGINAS (Parte 14 do Plano de Atualizações 2).
//
// Cada `page.tsx` do painel tem UMA entrada aqui, com tudo o que o front precisa saber sobre ela:
// quem a abre, a permissão do secretário, o módulo que a protege e onde aparece na barra lateral.
// A barra lateral (`layout/AppSidebar.tsx`), o `RouteGuard` (`lib/route-guards.ts`), a rota inicial
// e o módulo de cada página (`lib/modulos/rotas.ts`) são DERIVADOS daqui; nenhum deles repete regra.
//
// Esconder uma página é conveniência: quem decide é o servidor (regra 1). O teste-guarda
// (`paginas.test.ts`) reprova o build se existir `page.tsx` sem entrada, se uma permissão citada não
// existir no catálogo do back-end (`permissoes-contrato.json`) ou se a barra e o guard divergirem.
//
// Ordem das entradas = ordem dos subitens dentro de cada item da barra.

import type { UserType } from '@/types/api';
import type { ModuloId, SituacaoDoModulo } from '@/types/modulos';

export type TiposDaPagina = UserType[] | 'public' | 'authenticated';

export type Secao =
  | 'Geral'
  | 'Gestão Acadêmica'
  | 'Finanças'
  | 'Facturação'
  | 'Serviços'
  | 'Comunicação'
  | 'Administração';

export const ORDEM_DAS_SECOES: Secao[] = [
  'Geral',
  'Gestão Acadêmica',
  'Finanças',
  'Facturação',
  'Serviços',
  'Comunicação',
  'Administração',
];

/** Papel do administrador (`admin.role`). */
export type PapelAdmin = 'fpp' | 'adm' | 'gerente';

export interface Pagina {
  /** Caminho da rota; `[param]` para segmento dinâmico. */
  path: string;
  rotulo: string;
  /** Tipos EFETIVOS que a abrem (o secretário é efetivamente `academia`). */
  tipos: TiposDaPagina;
  /** Para onde vai quem não pode abrir (padrão: '/' ou '/login'). */
  redireciona?: string;
  /** Módulo do catálogo que protege a página. Herdado pelas páginas filhas. */
  modulo?: ModuloId;
  /** Permissão do catálogo do back-end exigida do secretário. Herdada pelas páginas filhas. */
  permissao?: string;
  /** Onde aparece na barra lateral. Sem `barra`, a página não tem item no menu. */
  barra?: { item: string; subitem?: string };
  /** Administrador: só estes papéis veem o item na barra (quem decide o acesso é o servidor). */
  papeisAdmin?: PapelAdmin[];
  /** Reservada à conta da própria academia: o secretário nunca a abre (herdado pelas filhas). */
  soContaDaAcademia?: boolean;
  /** Nem o secretário com permissão (lançar nota e falta é só do professor; herdado pelas filhas). */
  negadaAoSecretario?: boolean;
  /** Tipos REAIS que nunca a abrem (o encarregado não abre as páginas pessoais do estudante). */
  naoParaTipoReal?: UserType[];
  /** Exige este tipo REAL (o encarregado com educando escolhido tem tipo efetivo `estudante`). */
  tipoReal?: UserType;
  /** Fica fora da barra quando a academia é do ensino fundamental (não há cursos). */
  foraDoFundamental?: boolean;
  /** Só aparece na barra para academia do ensino fundamental ou misto. */
  soEscolarFundamentalOuMisto?: boolean;
  /** Só aparece na barra para academia do ensino superior. */
  soSuperior?: boolean;
  /** Só existe em ambiente de teste ou desenvolvimento. */
  soEmTestes?: boolean;
}

/** Item da barra lateral: nome, seção por módulo e ícone (nome Iconify). */
export interface ItemDaBarra {
  nome: string;
  secao: Secao;
  icone: string;
}

/** Ordem das seções e, dentro de cada uma, a ordem dos itens. */
export const ITENS_DA_BARRA: ItemDaBarra[] = [
  { nome: 'Painel', secao: 'Geral', icone: 'flowbite:grid-outline' },
  { nome: 'Perfil', secao: 'Geral', icone: 'ix:user-profile' },
  { nome: 'Assinatura', secao: 'Geral', icone: 'mdi:cube-outline' },
  { nome: 'Minhas turmas', secao: 'Geral', icone: 'mdi:google-classroom' },
  { nome: 'Meus educandos', secao: 'Geral', icone: 'mdi:account-child-outline' },
  // Grupos por CONTEXTO (Parte 14): tudo o que é de um assunto fica junto, inclusive a configuração.
  { nome: 'Estudantes', secao: 'Gestão Acadêmica', icone: 'mdi:account-school' },
  { nome: 'Professores', secao: 'Gestão Acadêmica', icone: 'mdi:human-male-board' },
  { nome: 'Cursos e Matérias', secao: 'Gestão Acadêmica', icone: 'mdi:book-open-variant-outline' },
  { nome: 'Turmas', secao: 'Gestão Acadêmica', icone: 'eos-icons:cluster-management-outlined' },
  { nome: 'Notas', secao: 'Gestão Acadêmica', icone: 'vaadin:records' },
  { nome: 'Faltas', secao: 'Gestão Acadêmica', icone: 'mdi:calendar-remove-outline' },
  { nome: 'Avaliações', secao: 'Gestão Acadêmica', icone: 'mdi:clipboard-check-outline' },
  { nome: 'Ano Letivo', secao: 'Gestão Acadêmica', icone: 'mdi:calendar-month-outline' },
  { nome: 'Finanças', secao: 'Finanças', icone: 'mdi:credit-card-outline' },
  { nome: 'Pagamentos', secao: 'Finanças', icone: 'mdi:cash-clock' },
  { nome: 'Facturação', secao: 'Facturação', icone: 'mdi:file-document-outline' },
  { nome: 'Serviços', secao: 'Serviços', icone: 'mdi:package-variant-closed-plus' },
  { nome: 'Comunicação', secao: 'Comunicação', icone: 'mdi:message-text-outline' },
  { nome: 'Secretários', secao: 'Administração', icone: 'mdi:account-key-outline' },
  { nome: 'Instituições', secao: 'Administração', icone: 'fluent-emoji-high-contrast:school' },
  { nome: 'Módulos', secao: 'Administração', icone: 'mdi:cube-outline' },
  { nome: 'Administradores', secao: 'Administração', icone: 'mdi:account-tie-outline' },
  { nome: 'Auditoria', secao: 'Administração', icone: 'mdi:clipboard-search-outline' },
  { nome: 'Armazenamento', secao: 'Administração', icone: 'mdi:cloud-outline' },
  { nome: 'Configurações', secao: 'Administração', icone: 'mdi:cog-outline' },
  { nome: 'Testes', secao: 'Administração', icone: 'mdi:flask-outline' },
];

const ADMIN: UserType[] = ['admin'];
const ACADEMIA: UserType[] = ['academia'];
const ADMIN_ACADEMIA: UserType[] = ['admin', 'academia'];
const ESTUDANTE: UserType[] = ['estudante'];

export const PAGINAS: Pagina[] = [
  // ───────────────────────── públicas (fora do painel) ─────────────────────────
  { path: '/', rotulo: 'Início', tipos: 'public', redireciona: '/painel' },
  { path: '/login', rotulo: 'Entrar', tipos: 'public', redireciona: '/' },
  { path: '/esqueci-senha', rotulo: 'Esqueci a senha', tipos: 'public', redireciona: '/' },
  { path: '/dominis/esqueci-senha', rotulo: 'Esqueci a senha (administrador)', tipos: 'public', redireciona: '/' },
  { path: '/verificar-email/[token]', rotulo: 'Verificar e-mail', tipos: 'public' },
  { path: '/cadastro-academia', rotulo: 'Cadastro de instituição', tipos: 'public' },
  { path: '/recuperar-senha/[token]', rotulo: 'Recuperar senha', tipos: 'public' },
  { path: '/ativar-conta', rotulo: 'Ativar a conta', tipos: 'public' },
  { path: '/error-404', rotulo: 'Página não encontrada', tipos: 'public' },

  // ───────────────────────── geral ─────────────────────────
  { path: '/painel', rotulo: 'Painel', tipos: 'authenticated', redireciona: '/', barra: { item: 'Painel' } },
  { path: '/perfil', rotulo: 'Perfil', tipos: 'authenticated', redireciona: '/login', barra: { item: 'Perfil' } },
  { path: '/trocar-senha', rotulo: 'Trocar a senha', tipos: 'authenticated', redireciona: '/login' },
  { path: '/assinatura', rotulo: 'Assinatura', tipos: ACADEMIA, redireciona: '/painel', soContaDaAcademia: true, barra: { item: 'Assinatura' } },
  { path: '/assinatura/[modulo]', rotulo: 'Assinatura do módulo', tipos: ACADEMIA, redireciona: '/painel', soContaDaAcademia: true },
  { path: '/assinatura/excedente', rotulo: 'Mais estudantes (excedente)', tipos: ACADEMIA, redireciona: '/painel', soContaDaAcademia: true },
  { path: '/assinatura/historico', rotulo: 'Histórico de períodos', tipos: ACADEMIA, redireciona: '/painel', soContaDaAcademia: true },
  { path: '/assinatura/pedidos', rotulo: 'Pedidos e pagamentos', tipos: ACADEMIA, redireciona: '/painel', soContaDaAcademia: true },
  { path: '/assinatura/regras-de-cobranca', rotulo: 'Como funciona a cobrança', tipos: ACADEMIA, redireciona: '/painel', soContaDaAcademia: true },
  { path: '/professor', rotulo: 'Minhas turmas', tipos: ['professor'], redireciona: '/painel', modulo: 'gestao_academica', barra: { item: 'Minhas turmas' } }, // aqui o professor lança, corrige e remove notas e faltas (Plano 2, Parte 2)
  { path: '/professor/lancar-notas', rotulo: 'Lançar notas por planilha', tipos: ['professor'], redireciona: '/professor', modulo: 'gestao_academica' },
  { path: '/professor/lancar-faltas', rotulo: 'Lançar faltas por planilha', tipos: ['professor'], redireciona: '/professor', modulo: 'gestao_academica' },
  { path: '/encarregado', rotulo: 'Meus educandos', tipos: ['encarregado', 'estudante'], redireciona: '/painel', tipoReal: 'encarregado', barra: { item: 'Meus educandos' } },

  // ───────────────────────── Gestão Acadêmica ─────────────────────────
  { path: '/gerenciamento', rotulo: 'Gerenciamento', tipos: ACADEMIA, redireciona: '/', modulo: 'gestao_academica' },
  { path: '/gerenciamento/cursos', rotulo: 'Cursos', tipos: ACADEMIA, redireciona: '/', permissao: 'cursos.gerir', foraDoFundamental: true, barra: { item: 'Cursos e Matérias', subitem: 'Cursos' } },
  { path: '/gerenciamento/materias-disciplinares', rotulo: 'Matérias', tipos: ACADEMIA, redireciona: '/', permissao: 'materias.ver', barra: { item: 'Cursos e Matérias', subitem: 'Matérias' } },
  { path: '/gerenciamento/materias', rotulo: 'Matérias', tipos: ACADEMIA, redireciona: '/', permissao: 'materias.ver' },
  { path: '/gerenciamento/sumarios', rotulo: 'Sumários', tipos: ACADEMIA, redireciona: '/', permissao: 'sumarios.ver', barra: { item: 'Cursos e Matérias', subitem: 'Sumários' } },
  { path: '/gerenciamento/turmas', rotulo: 'Turmas', tipos: ACADEMIA, redireciona: '/', permissao: 'turmas.ver', barra: { item: 'Turmas', subitem: 'Turmas' } },

  { path: '/estudantes', rotulo: 'Estudantes', tipos: ADMIN_ACADEMIA, redireciona: '/', modulo: 'gestao_academica', permissao: 'estudantes.ver', barra: { item: 'Estudantes', subitem: 'Listar' } },
  { path: '/estudantes/cadastrar', rotulo: 'Cadastrar estudantes', tipos: ACADEMIA, redireciona: '/', permissao: 'estudantes.cadastrar', barra: { item: 'Estudantes', subitem: 'Cadastrar' } },
  { path: '/estudantes/credenciais', rotulo: 'Credenciais', tipos: ACADEMIA, redireciona: '/', permissao: 'estudantes.credenciais', barra: { item: 'Estudantes', subitem: 'Credenciais' } },
  { path: '/estudantes/encarregados', rotulo: 'Encarregados', tipos: ADMIN_ACADEMIA, redireciona: '/', permissao: 'encarregados.ver', barra: { item: 'Estudantes', subitem: 'Encarregados' } },
  { path: '/estudantes/encarregados/[codigo]', rotulo: 'Encarregado', tipos: ADMIN_ACADEMIA, redireciona: '/', permissao: 'encarregados.ver' },

  { path: '/professores', rotulo: 'Professores', tipos: ACADEMIA, redireciona: '/painel', modulo: 'gestao_academica', permissao: 'professores.ver', barra: { item: 'Professores' } },
  { path: '/secretarios', rotulo: 'Secretários', tipos: ACADEMIA, redireciona: '/painel', soContaDaAcademia: true, barra: { item: 'Secretários' } },

  { path: '/notas', rotulo: 'Notas', tipos: 'authenticated', redireciona: '/login', modulo: 'gestao_academica', permissao: 'notas.ver', barra: { item: 'Notas', subitem: 'Notas' } },
  { path: '/faltas', rotulo: 'Faltas', tipos: 'authenticated', redireciona: '/login', modulo: 'gestao_academica', permissao: 'faltas.ver', barra: { item: 'Faltas', subitem: 'Faltas' } },
  { path: '/faltas/configuracoes', rotulo: 'Limite de faltas', tipos: ACADEMIA, redireciona: '/faltas', permissao: 'faltas.configurar', barra: { item: 'Faltas', subitem: 'Limite de faltas' } },

  { path: '/avaliacoes', rotulo: 'Avaliações', tipos: 'authenticated', redireciona: '/login', modulo: 'gestao_academica', permissao: 'avaliacoes.ver' },
  { path: '/avaliacoes/avaliacoes-finais', rotulo: 'Avaliações Finais', tipos: 'authenticated', redireciona: '/login', barra: { item: 'Avaliações', subitem: 'Avaliações Finais' } },
  { path: '/avaliacoes/guia-avaliacao-final', rotulo: 'Guia de avaliação final', tipos: ACADEMIA, redireciona: '/', modulo: 'gestao_academica', permissao: 'avaliacoes.ver', soSuperior: true, barra: { item: 'Avaliações', subitem: 'Guia de avaliação final' } },
  { path: '/avaliacoes/guias-avaliacao-final', rotulo: 'Guias de avaliação final', tipos: ADMIN, redireciona: '/', barra: { item: 'Avaliações', subitem: 'Guias de avaliação final' } },

  { path: '/solicitacoes', rotulo: 'Solicitações', tipos: ['admin', 'academia', 'estudante'], redireciona: '/', modulo: 'gestao_academica', permissao: 'estudantes.situacao', barra: { item: 'Estudantes', subitem: 'Solicitações' } },

  // ───────────────────────── Finanças e Facturação ─────────────────────────
  // Entrada-pai sem página própria: as páginas de /financas herdam o módulo e a permissão.
  { path: '/financas', rotulo: 'Finanças', tipos: ADMIN_ACADEMIA, modulo: 'financas', permissao: 'financeiro.ver' },
  { path: '/financas/configuracoes', rotulo: 'Configurações de finanças', tipos: ADMIN_ACADEMIA, redireciona: '/', barra: { item: 'Finanças', subitem: 'Configurações' } },
  { path: '/financas/configuracoes/provedor', rotulo: 'Provedor de pagamento', tipos: ADMIN_ACADEMIA, redireciona: '/', soContaDaAcademia: true },
  { path: '/financas/configuracoes/mensalidade', rotulo: 'Mensalidade', tipos: ADMIN_ACADEMIA, redireciona: '/' },
  { path: '/financas/configuracoes/mensalidade/criar', rotulo: 'Criar mensalidade', tipos: ADMIN_ACADEMIA, redireciona: '/' },
  { path: '/financas/configuracoes/mensalidade/editar', rotulo: 'Editar mensalidade', tipos: ADMIN_ACADEMIA, redireciona: '/' },
  { path: '/financas/configuracoes/mensalidade/inicio-cobranca', rotulo: 'Início da cobrança', tipos: ADMIN_ACADEMIA, redireciona: '/' },
  { path: '/financas/gestao-cobrancas', rotulo: 'Gestão de Cobranças', tipos: ACADEMIA, redireciona: '/', barra: { item: 'Finanças', subitem: 'Gestão de Cobranças' } },
  { path: '/financas/gestao-cobrancas/anular-mensalidade', rotulo: 'Anular mensalidade', tipos: ACADEMIA, redireciona: '/' },
  { path: '/financas/gestao-cobrancas/reativar-mensalidade', rotulo: 'Reativar mensalidade', tipos: ACADEMIA, redireciona: '/' },
  { path: '/financas/gestao-cobrancas/cancelar-cobranca', rotulo: 'Cancelar cobrança', tipos: ACADEMIA, redireciona: '/' },
  { path: '/financas/pagamentos', rotulo: 'Pagamentos', tipos: ADMIN_ACADEMIA, redireciona: '/', barra: { item: 'Finanças', subitem: 'Pagamentos' } },
  { path: '/financas/pagamentos/mensalidades', rotulo: 'Pagamentos de mensalidades', tipos: ADMIN_ACADEMIA, redireciona: '/' },
  { path: '/pagamentos', rotulo: 'Meus pagamentos', tipos: ESTUDANTE, redireciona: '/login', modulo: 'financas', barra: { item: 'Pagamentos' } },
  { path: '/facturacao', rotulo: 'Facturação', tipos: ADMIN_ACADEMIA, redireciona: '/', modulo: 'facturacao', permissao: 'financeiro.ver', papeisAdmin: ['fpp'], barra: { item: 'Facturação' } },

  // ───────────────────────── Serviços ─────────────────────────
  // Entrada-pai sem página própria: as páginas de /servicos-extras herdam o módulo.
  { path: '/servicos-extras', rotulo: 'Serviços', tipos: 'authenticated', modulo: 'servicos' },
  { path: '/servicos-extras/catalogo', rotulo: 'Catálogo', tipos: ESTUDANTE, redireciona: '/', barra: { item: 'Serviços', subitem: 'Catálogo' } },
  { path: '/servicos-extras/minhas-inscricoes', rotulo: 'Minhas Inscrições', tipos: ESTUDANTE, redireciona: '/', barra: { item: 'Serviços', subitem: 'Minhas Inscrições' } },
  { path: '/servicos-extras/transporte', rotulo: 'Transporte', tipos: ACADEMIA, redireciona: '/', permissao: 'servicos_extras.ver', barra: { item: 'Serviços', subitem: 'Transporte' } },
  { path: '/servicos-extras/atividades', rotulo: 'Atividades', tipos: ACADEMIA, redireciona: '/', permissao: 'servicos_extras.ver', barra: { item: 'Serviços', subitem: 'Atividades' } },
  { path: '/servicos-extras/atividades/criar', rotulo: 'Criar atividade', tipos: ACADEMIA, redireciona: '/' },
  { path: '/servicos-extras/atividades/editar/[id]', rotulo: 'Editar atividade', tipos: ACADEMIA, redireciona: '/' },
  { path: '/servicos-extras/inscricoes', rotulo: 'Inscrições', tipos: ACADEMIA, redireciona: '/', permissao: 'servicos_extras.ver', barra: { item: 'Serviços', subitem: 'Inscrições' } },

  // ───────────────────────── Comunicação ─────────────────────────
  { path: '/comunicacao', rotulo: 'Comunicação', tipos: ADMIN_ACADEMIA, redireciona: '/painel', modulo: 'comunicacao', permissao: 'comunicacao.ver', barra: { item: 'Comunicação' } },

  // ───────────────────────── Administração (Spuri) ─────────────────────────
  { path: '/academias', rotulo: 'Instituições', tipos: ADMIN, redireciona: '/', barra: { item: 'Instituições', subitem: 'Listar' } },
  { path: '/academias/cadastrar', rotulo: 'Cadastrar instituição', tipos: ADMIN, redireciona: '/', barra: { item: 'Instituições', subitem: 'Cadastrar' } },
  { path: '/solicitacoes-nif', rotulo: 'Solicitações de NIF', tipos: ADMIN, redireciona: '/', barra: { item: 'Instituições', subitem: 'Solicitações de NIF' } },
  { path: '/academias/solicitacoes-cadastro', rotulo: 'Solicitações de cadastro', tipos: ADMIN, redireciona: '/', barra: { item: 'Instituições', subitem: 'Solicitações de cadastro' } },
  { path: '/modulos', rotulo: 'Módulos', tipos: ADMIN, redireciona: '/', barra: { item: 'Módulos', subitem: 'Visão geral' } },
  { path: '/modulos/precos', rotulo: 'Preços dos módulos', tipos: ADMIN, redireciona: '/', barra: { item: 'Módulos', subitem: 'Preços dos módulos' } },
  { path: '/modulos/pagamentos-manuais', rotulo: 'Pagamentos manuais', tipos: ADMIN, redireciona: '/', barra: { item: 'Módulos', subitem: 'Pagamentos manuais' } },
  { path: '/administradores', rotulo: 'Administradores', tipos: ADMIN, barra: { item: 'Administradores' } },
  { path: '/auditoria', rotulo: 'Auditoria', tipos: ADMIN, papeisAdmin: ['fpp', 'adm'], barra: { item: 'Auditoria' } },
  { path: '/armazenamento', rotulo: 'Armazenamento', tipos: ADMIN, redireciona: '/', barra: { item: 'Armazenamento' } },

  // ───────────────────────── Configurações ─────────────────────────
  { path: '/configuracoes/personalizar', rotulo: 'Personalizar', tipos: 'authenticated', redireciona: '/login', soContaDaAcademia: true, naoParaTipoReal: ['encarregado'], barra: { item: 'Configurações', subitem: 'Personalizar' } },
  { path: '/configuracoes/ano-letivo', rotulo: 'Ano Letivo', tipos: ADMIN_ACADEMIA, redireciona: '/', modulo: 'gestao_academica', permissao: 'ano_letivo.gerir', papeisAdmin: ['fpp'], barra: { item: 'Ano Letivo', subitem: 'Ano Letivo' } },
  { path: '/configuracoes/anos-academicos', rotulo: 'Anos acadêmicos', tipos: ACADEMIA, redireciona: '/', modulo: 'gestao_academica', permissao: 'ano_letivo.gerir', soEscolarFundamentalOuMisto: true, barra: { item: 'Ano Letivo', subitem: 'Anos acadêmicos' } },
  { path: '/configuracoes/matricula', rotulo: 'Matrícula', tipos: ACADEMIA, redireciona: '/', modulo: 'gestao_academica', permissao: 'estudantes.cadastrar', barra: { item: 'Estudantes', subitem: 'Matrícula' } },
  { path: '/configuracoes/seguranca', rotulo: 'Segurança', tipos: ['admin', 'academia', 'estudante', 'professor', 'encarregado'], redireciona: '/', papeisAdmin: ['fpp'], barra: { item: 'Configurações', subitem: 'Segurança' } },
  { path: '/configuracoes/sistema', rotulo: 'Sistema', tipos: ADMIN, redireciona: '/', papeisAdmin: ['fpp', 'adm'], barra: { item: 'Configurações', subitem: 'Sistema' } },
  // Endereços antigos: só redirecionam para /modulos (sem item na barra).
  { path: '/configuracoes/modulos-precos', rotulo: 'Preços dos módulos (endereço antigo)', tipos: ADMIN, redireciona: '/' },
  { path: '/configuracoes/pagamentos-manuais', rotulo: 'Pagamentos manuais (endereço antigo)', tipos: ADMIN, redireciona: '/' },

  // ───────────────────────── Testes ─────────────────────────
  { path: '/testes', rotulo: 'Testes', tipos: ACADEMIA, redireciona: '/painel', soEmTestes: true, barra: { item: 'Testes' } },
];

// ───────────────────────── resolução de caminhos ─────────────────────────

/** Tira a barra final (menos na raiz). */
export function normalizarCaminho(pathname: string): string {
  return pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : pathname;
}

const padraoDe = (path: string): RegExp =>
  new RegExp(`^${path.split('/').map((s) => (s.startsWith('[') ? '[^/]+' : s.replace(/[.*+?^${}()|\\]/g, '\\$&'))).join('/')}$`);

const PADROES = PAGINAS.map((p) => ({ pagina: p, regex: padraoDe(p.path) }));

/** A entrada exata do caminho (com segmentos dinâmicos), ou null. Estáticas vencem as dinâmicas. */
export function paginaDe(pathname: string): Pagina | null {
  const caminho = normalizarCaminho(pathname);
  const exata = PAGINAS.find((p) => p.path === caminho);
  if (exata) return exata;
  const dinamica = PADROES.find(({ pagina, regex }) => pagina.path.includes('[') && regex.test(caminho));
  return dinamica ? dinamica.pagina : null;
}

const dentroDe = (pathname: string, prefixo: string): boolean => pathname === prefixo || pathname.startsWith(`${prefixo}/`);

// Mais específicas primeiro: a regra de uma página filha vem da própria entrada ou, na falta, da mais próxima acima.
const PAGINAS_POR_ESPECIFICIDADE = [...PAGINAS]
  .filter((p) => !p.path.includes('['))
  .sort((a, b) => b.path.length - a.path.length);

/** Procura `campo` na entrada do caminho ou, se ela não o define, na entrada-pai mais próxima. */
export function herdar<K extends keyof Pagina>(pathname: string, campo: K): Pagina[K] | undefined {
  const caminho = normalizarCaminho(pathname);
  const propria = paginaDe(caminho);
  if (propria && propria[campo] !== undefined) return propria[campo];
  for (const p of PAGINAS_POR_ESPECIFICIDADE) {
    if (p.path === '/' || !dentroDe(caminho, p.path)) continue;
    if (p[campo] !== undefined) return p[campo];
  }
  return undefined;
}

// ───────────────────────── regras derivadas ─────────────────────────

/** Módulo que governa a página, ou null (conta, perfil, assinatura, administração). */
export function moduloDaPagina(pathname: string): ModuloId | null {
  return herdar(pathname, 'modulo') ?? null;
}

/** Permissão exigida do secretário (ou null se qualquer secretário a vê). */
export function permissaoDaPaginaManifesto(pathname: string): string | null {
  return herdar(pathname, 'permissao') ?? null;
}

export function paginaReservadaAAcademia(pathname: string): boolean {
  return herdar(pathname, 'soContaDaAcademia') === true;
}

export function paginaNegadaAoSecretario(pathname: string): boolean {
  return herdar(pathname, 'negadaAoSecretario') === true;
}

/** Rota inicial de cada tipo REAL depois do login. */
export function rotaInicialDoManifesto(tipo: string | null | undefined, temEducando = false): string {
  if (tipo === 'professor') return '/professor';
  if (tipo === 'encarregado') return temEducando ? '/painel' : '/encarregado';
  return '/painel';
}

// ───────────────────────── barra lateral ─────────────────────────

/** Tudo o que a barra precisa saber de quem está olhando. */
export interface ContextoDaBarra {
  /** Tipo efetivo (`user.tipo`). */
  tipo: UserType | null;
  /** Tipo real (`user.tipo_real`); o secretário tem tipo efetivo `academia`. */
  tipoReal?: UserType | null;
  papelAdmin?: string | null;
  /** `escola` | `superior`. */
  nivel?: string | null;
  nivelEscolar?: string | null;
  permissoes?: string[];
  emTestes: boolean;
  /** Situação do módulo para a academia (servidor); sem resposta, nada é escondido. */
  situacaoDoModulo?: (modulo: ModuloId) => SituacaoDoModulo | undefined;
}

/** Páginas pessoais que professor e encarregado (sem educando) podem abrir. */
export const PAGINAS_DE_CONTA = ['/perfil', '/trocar-senha', '/configuracoes/seguranca'];

/** O secretário (com estas permissões) pode abrir a página? */
export function secretarioPodeAbrirPagina(pathname: string, permissoes: string[] | undefined): boolean {
  if (paginaReservadaAAcademia(pathname)) return false;
  if (paginaNegadaAoSecretario(pathname)) return false;
  const exigida = permissaoDaPaginaManifesto(pathname);
  return exigida === null || (permissoes ?? []).includes(exigida);
}

/** A página aparece na barra lateral para este usuário? */
export function visivelNaBarra(p: Pagina, ctx: ContextoDaBarra): boolean {
  if (!p.barra || !ctx.tipo) return false;
  if (p.soEmTestes && !ctx.emTestes) return false;

  // Professor e encarregado (sem educando) só têm a sua área, o perfil e a segurança.
  if (ctx.tipo === 'professor' || ctx.tipo === 'encarregado') {
    const propria = ctx.tipo === 'professor' ? '/professor' : '/encarregado';
    return p.path === propria || p.path === '/perfil' || p.path === '/configuracoes/seguranca';
  }

  if (p.tipoReal && ctx.tipoReal !== p.tipoReal) return false;
  if (p.naoParaTipoReal && ctx.tipoReal && p.naoParaTipoReal.includes(ctx.tipoReal)) return false;
  if (Array.isArray(p.tipos) && !p.tipos.includes(ctx.tipo)) return false;
  if (ctx.tipo === 'admin' && p.papeisAdmin && !p.papeisAdmin.includes((ctx.papelAdmin ?? '') as PapelAdmin)) return false;

  const fundamental = ctx.nivel === 'escola' && ctx.nivelEscolar === 'fundamental';
  const fundamentalOuMisto = ctx.nivel === 'escola' && ['fundamental', 'misto'].includes(ctx.nivelEscolar ?? '');
  if (p.foraDoFundamental && fundamental) return false;
  if (p.soEscolarFundamentalOuMisto && !fundamentalOuMisto) return false;
  if (p.soSuperior && ctx.nivel !== 'superior') return false;

  if (ctx.tipoReal === 'secretario' && !secretarioPodeAbrirPagina(p.path, ctx.permissoes)) return false;

  // Módulo nunca usado pela academia: a página nem aparece (o servidor também bloqueia).
  const modulo = moduloDaPagina(p.path);
  if (modulo && ctx.tipo !== 'admin' && ctx.situacaoDoModulo?.(modulo) === 'oculto') return false;

  return true;
}

export interface ItemMontado {
  nome: string;
  secao: Secao;
  icone: string;
  /** Item de link direto (sem subitens). */
  path?: string;
  subItems?: { name: string; path: string }[];
}

/** Itens da barra, na ordem das seções, já filtrados para o usuário. */
export function montarBarra(ctx: ContextoDaBarra): ItemMontado[] {
  const montados: ItemMontado[] = [];
  for (const item of ITENS_DA_BARRA) {
    const paginas = PAGINAS.filter((p) => p.barra?.item === item.nome && visivelNaBarra(p, ctx));
    if (paginas.length === 0) continue;
    const diretas = paginas.filter((p) => !p.barra?.subitem);
    if (diretas.length > 0) {
      montados.push({ ...item, path: diretas[0].path });
      continue;
    }
    // Um só subitem visível: link direto (um grupo que abre para uma única página não ajuda ninguém).
    // "Listar" sozinho não diz o que lista, por isso fica com o nome do grupo.
    if (paginas.length === 1) {
      const sub = paginas[0].barra!.subitem as string;
      montados.push({ ...item, nome: sub === 'Listar' ? item.nome : sub, path: paginas[0].path });
      continue;
    }
    montados.push({
      ...item,
      subItems: paginas.map((p) => ({ name: p.barra!.subitem as string, path: p.path })),
    });
  }
  return montados.sort((a, b) => ORDEM_DAS_SECOES.indexOf(a.secao) - ORDEM_DAS_SECOES.indexOf(b.secao));
}
