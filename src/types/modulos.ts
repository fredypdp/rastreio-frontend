// src/types/modulos.ts
//
// Plano de Atualizações, Parte 9 — módulos e assinaturas (seção 29 da
// Documentação da API, Tarefa 141 do `rastreio-backend`).

export type ModuloId = 'gestao_academica' | 'financas' | 'facturacao' | 'comunicacao' | 'servicos';
export type PlanoId = 'mensal' | 'trimestral' | 'semestral' | 'anual' | 'demonstracao';
export type OrigemPeriodo = 'plataforma' | 'manual' | 'demonstracao';
export type TipoPreco = 'por_limite' | 'por_estudante' | 'fixo_por_plano' | 'pacotes';
export type RecursoModulo = 'cadastro_estudantes' | 'cadastro_encarregado';

/** Estado de um módulo para a academia, calculado pelas datas do período. */
export interface EstadoModulo {
  modulo: ModuloId;
  ativo: boolean;
  plano?: PlanoId;
  origem?: OrigemPeriodo;
  inicio?: string;
  fim?: string;
  /** Fim do último período já comprado (renovação antecipada). */
  fim_contratado?: string;
  limite: number;
  limite_contratado: number;
  recursos_excluidos: RecursoModulo[];
  periodo_id?: string;
}

/** GET /modulos/ativos — qualquer perfil. */
export interface ModulosAtivosResponse {
  data: {
    codigo_academia: string;
    modulos: EstadoModulo[];
    pode_contratar: boolean;
    em_demonstracao: boolean;
  };
}

export interface PrecoVigente {
  chave: string;
  modulo: ModuloId;
  descricao: string;
  valor: number;
  versao: number;
  atualizado_em: string;
}

export interface PlanoCatalogo {
  id: PlanoId;
  nome: string;
  meses?: number;
  dias: number;
  gratuito: boolean;
  recursos_excluidos: RecursoModulo[];
  /** Preço fixo do plano (Facturação), ao preço vigente. */
  valor?: number;
}

export interface PacoteSms {
  id: string;
  nome: string;
  quantidade: number;
  preco_por_sms: number;
  total: number;
}

export interface ModuloCatalogo {
  id: ModuloId;
  nome: string;
  tipo_preco: TipoPreco;
  cobra_por_estudante: boolean;
  estado: EstadoModulo;
  planos: PlanoCatalogo[];
  pacotes?: PacoteSms[];
  precos: PrecoVigente[];
}

export interface PeriodoAssinatura {
  id: string;
  codigo_academia: string;
  modulo: ModuloId;
  plano: PlanoId;
  origem: OrigemPeriodo;
  inicio: string;
  fim: string;
  limite_contratado: number;
  limite: number;
  preco_fixo?: number;
  preco_unitario?: number;
  valor: number;
  cobranca_id?: string;
  cancelado_em?: string;
}

export interface LimiteEstudantes {
  vigente: number;
  anterior: number;
  estudantes_ativos: number;
  vagas_restantes: number;
}

/** GET /academia/modulos (e, sem `modulos`, GET /admin/academias/:codigo/modulos). */
export interface AssinaturaResponse {
  data: {
    codigo_academia: string;
    limite: LimiteEstudantes;
    demonstracao: { disponivel: boolean; usada: boolean; em_curso: boolean };
    estados: EstadoModulo[];
    periodos: PeriodoAssinatura[];
    modulos?: ModuloCatalogo[];
  };
}

export interface CotacaoPlano {
  modulo: ModuloId;
  plano: PlanoId;
  meses: number;
  dias: number;
  limite?: number;
  valor_mensal: number;
  total: number;
  preco_fixo?: number;
  preco_unitario?: number;
}

export interface CotacaoPlanoResponse {
  data: CotacaoPlano;
  estudantes_ativos: number;
  limite_anterior: number;
}

export interface LinhaExcedente {
  modulo: ModuloId;
  plano: PlanoId;
  preco_unitario: number;
  quantidade: number;
  meses_restantes: number;
  valor: number;
}

export interface CotacaoExcedenteResponse {
  data: { quantidade: number; linhas: LinhaExcedente[]; total: number };
}

export interface DemonstracaoResponse {
  message: string;
  data: { periodos: PeriodoAssinatura[] };
}

// ── Preços (só FPP) ─────────────────────────────────────────────────────────

export interface VersaoPreco {
  id: number;
  chave: string;
  versao: number;
  valor_anterior: number | null;
  valor_novo: number;
  alterado_por?: string;
  alterado_por_nome?: string;
  motivo: string;
  criado_em: string;
}

export interface SolicitarAlteracaoPrecoRequest {
  chave: string;
  valor: number;
  motivo: string;
}

export interface SolicitarAlteracaoPrecoResponse {
  message: string;
  data: {
    alteracao_id: string;
    chave: string;
    valor_anterior: number;
    valor_novo: number;
    email_mascarado: string;
    expira_em_segundos: number;
    reenvio_em_segundos: number;
  };
}

export interface ConfirmarAlteracaoPrecoResponse {
  message: string;
  data: {
    chave: string;
    modulo: ModuloId;
    descricao: string;
    valor_anterior: number;
    valor_novo: number;
    versao: number;
    em: string;
  };
}
