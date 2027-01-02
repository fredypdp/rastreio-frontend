// src/types/modulos.ts
//
// Plano de Atualizações, Parte 9 — módulos e assinaturas (seção 29 da
// Documentação da API, Tarefa 141 do `rastreio-backend`) e Parte 10 — contratação
// paga e excedente (seção 29.10, Tarefa 142 do `rastreio-backend`).

import type { ReferenciaDePagamento, ReferenciaSituacao } from "./api";

export type ModuloId = 'gestao_academica' | 'financas' | 'facturacao' | 'comunicacao' | 'servicos';
export type PlanoId = 'mensal' | 'trimestral' | 'semestral' | 'anual' | 'demonstracao';
export type OrigemPeriodo = 'plataforma' | 'manual' | 'demonstracao';
export type TipoPreco = 'por_limite' | 'por_estudante' | 'pacotes';
/** Recurso que um plano pode excluir. Hoje só a demonstração, que exclui o envio de credenciais (Tarefa 148 do `rastreio-backend`). */
export type RecursoModulo = 'envio_credenciais_estudantes';

/**
 * Situação de um módulo para a academia (Parte 14 do Plano 2): `ativo` (tudo funciona), `consulta`
 * (inativo, mas já contratado: só consultar) ou `oculto` (nunca usado: some e fica bloqueado).
 */
export type SituacaoDoModulo = 'ativo' | 'consulta' | 'oculto';

/** Estado de um módulo para a academia, calculado pelas datas do período. */
export interface EstadoModulo {
  modulo: ModuloId;
  ativo: boolean;
  /** Vem do servidor; ausente em servidor antigo (então inativo = `consulta`, nada é escondido). */
  situacao?: SituacaoDoModulo;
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
  /** Só a Comunicação, depois da primeira compra: SMS ainda disponíveis. */
  sms_restantes?: number;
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
}

export interface PacoteSms {
  id: string;
  nome: string;
  quantidade: number;
  preco_por_sms: number;
  total: number;
}

/** Cota de SMS (Parte 23): da academia ou do próprio Spuri. */
export interface CotaSmsResponse {
  data: {
    cota: { saldo: number; total_do_ciclo: number; comprou: boolean };
    extrato: MovimentoCotaSms[];
    total: number;
    pacotes: PacoteSms[];
  };
}

export interface MovimentoCotaSms {
  id: string;
  tipo: 'credito' | 'consumo' | 'devolucao' | 'excedente';
  quantidade: number;
  saldo_apos: number;
  pacote?: string;
  valor?: number;
  motivo?: string;
  criado_em: string;
}

/** GET /admin/comunicacao/cota-spuri — saldo de SMS do Spuri, a partir do provedor. */
export interface SaldoSmsSpuriResponse {
  data: {
    /** false: nunca houve leitura do provedor e nada é enviado. */
    tem_leitura: boolean;
    saldo_provedor: number;
    reservado_academias: number;
    /** Pode ser negativo: as academias têm mais por usar do que o provedor tem. */
    disponivel_spuri: number;
    postpaid: boolean;
    lido_em?: string | null;
    /** true: os números são os da última leitura. */
    consulta_falhou: boolean;
    /** Histórico como o provedor o devolve (a forma dos itens não é garantida). */
    carregamentos: unknown[];
    /** Movimentos da antiga cota do Spuri, só para consulta. */
    extrato: MovimentoCotaSms[];
    total: number;
  };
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
  /** Aumentos pagos que só valem num intervalo; `limite` já conta os que valem hoje. */
  acrescimos?: AcrescimoDeLimite[];
}

export interface AcrescimoDeLimite {
  quantidade: number;
  /** Ausente: desde o início do período. */
  vale_desde?: string;
  /** Ausente: até ao fim do período. */
  vale_ate?: string;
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
    /** Há Gestão Acadêmica PAGA em curso? Sem ela os outros módulos não se contratam (a demonstração não conta). */
    gestao_academica_contratada?: boolean;
    /**
     * Parte 30 (back-end, Tarefa 152): `disponivel` é falso se a demonstração já foi usada OU se há plano/módulo
     * PAGO em curso. `motivo_indisponivel` diz qual dos dois ('' quando disponível). Servidor anterior à 7.6.0
     * não manda os dois últimos campos.
     */
    demonstracao: {
      disponivel: boolean;
      usada: boolean;
      em_curso: boolean;
      plano_pago_em_curso?: boolean;
      motivo_indisponivel?: 'ja_usada' | 'plano_pago_em_curso' | '';
    };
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
  /** Cobertura a cobrar no mesmo pedido (uma linha por módulo); `total` é só o deste plano. */
  diferencas?: LinhaExcedente[];
  /** O que se paga: `total` mais as diferenças. */
  total_a_pagar: number;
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
  /** O que o limite do período ganha. */
  quantidade: number;
  /** O que se paga (na Gestão Acadêmica, só o que passa de 1.000). */
  quantidade_cobrada: number;
  meses_restantes: number;
  valor: number;
  periodo_id?: string;
  /** Linha do próprio período que o pedido vai criar. */
  periodo_novo?: boolean;
  periodo_inicio?: string;
  periodo_fim?: string;
  /** Intervalo que a linha cobre, quando não é o período inteiro. */
  vale_desde?: string;
  vale_ate?: string;
}

export interface CotacaoExcedente {
  quantidade: number;
  limite_atual: number;
  limite_novo: number;
  linhas: LinhaExcedente[];
  total: number;
  /** false: o limite sobe na hora, sem pedido nem pagamento. */
  requer_pagamento: boolean;
}

export interface CotacaoExcedenteResponse {
  data: CotacaoExcedente;
}

/** POST /academia/modulos/excedente quando não há valor a pagar. */
export interface ExcedenteSemPagamentoResponse {
  message: string;
  sem_pagamento: true;
  data: CotacaoExcedente;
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

// ── Contratação paga e excedente (Parte 10, só a academia) ──────────────────

/** Métodos que o provedor ativo do Spuri aceita para a academia pagar. */
export type MetodoPagamentoModulo = 'REF' | 'GPO' | 'GPO_QR';
export type TipoPedido = 'contratacao' | 'excedente';

/**
 * Estado do pedido, derivado da cobrança pelo servidor. `confirmando` é o
 * pagamento já confirmado com a ativação ainda em curso: ler de novo aplica.
 */
export type EstadoPedido = 'aguardando_pagamento' | 'confirmando' | 'pago' | 'cancelado' | 'expirado' | 'falhou';

/** GET /academia/modulos/pagamento. Sem provedor do Spuri: `configurado: false` e `metodos: []`. */
export interface MetodosPagamentoModulosResponse {
  data: { configurado: boolean; provedor: string; metodos: MetodoPagamentoModulo[] };
}

/** O que a academia precisa para pagar uma cobrança aberta. */
export interface PagamentoPedido {
  cobranca_id: string;
  provedor?: string;
  status: string;
  metodo: MetodoPagamentoModulo;
  merchant_transaction_id?: string;
  /** Só no `GPO_QR`. */
  qr_code?: string;
  /** Resposta do provedor já sem segredos (entidade e referência no `REF`). */
  response?: Record<string, unknown>;
  /** Plano 2, Parte 34: entidade e número a pagar, só em pedidos por referência. */
  referencia?: ReferenciaDePagamento;
  referencia_situacao?: ReferenciaSituacao;
  mensagem?: string;
}

/** O que ficou aplicado depois do pagamento (só em pedidos `pago`). */
export interface ResultadoPedido {
  tipo: TipoPedido;
  periodo_id?: string;
  periodo_novo?: boolean;
  linhas_aplicadas?: ModuloId[];
  /** Módulos cujo período acabou entre o pedido e o pagamento: o dinheiro entrou e o FPP trata. */
  linhas_sem_periodo?: ModuloId[];
  /** Ativado depois de a Gestão Acadêmica acabar: o FPP confere. */
  sem_gestao_academica?: boolean;
}

export interface PedidoModulo {
  id: string;
  tipo: TipoPedido;
  modulo?: ModuloId;
  plano?: PlanoId | (string & {});
  /** Contratação por estudante. */
  limite?: number;
  /** Excedente. */
  quantidade?: number;
  valor: number;
  /** `MANUAL`: módulo atribuído pelo FPP depois de um pagamento fora do sistema (Parte 11). */
  metodo: MetodoPagamentoModulo | 'MANUAL';
  estado: EstadoPedido;
  criado_em: string;
  aplicado_em?: string;
  cancelado_em?: string;
  encerrado_motivo?: string;
  /** Cotação congelada na criação (CotacaoPlano ou o excedente). */
  cotacao: unknown;
  resultado?: ResultadoPedido;
  pagamento?: PagamentoPedido;
}

/** `limite` só na Gestão Acadêmica (a API recusa-o nos outros); `telefone` só no `GPO`. */
export interface ContratarModuloRequest {
  modulo: ModuloId;
  /** Na Comunicação é o identificador do pacote de SMS (`basico`, `start`…). */
  plano: PlanoId | (string & {});
  limite?: number;
  metodo: MetodoPagamentoModulo;
  telefone?: string;
}

export interface ComprarExcedenteRequest {
  quantidade: number;
  /** O limite mostrado na cotação (obrigatório quando não há valor a pagar). */
  limite_atual: number;
  /** Ausente quando não há valor a pagar. */
  metodo?: MetodoPagamentoModulo;
  telefone?: string;
}

/** 201 (pedido novo) ou 200 com `reaproveitado: true` (o mesmo pedido já estava aberto). */
export interface PedidoCriadoResponse {
  message: string;
  reaproveitado: boolean;
  data: PedidoModulo;
}

export interface PedidoResponse {
  message?: string;
  data: PedidoModulo;
}

export interface PedidosResponse {
  data: PedidoModulo[];
  total: number;
  limit: number;
  offset: number;
}

/** `code` do 409 que traz o pedido aberto do mesmo módulo. */
export const CODIGO_PEDIDO_PENDENTE = 'pedido_pendente';

// ---------------------------------------------------------------------------
// Parte 11 — pagamento manual (só o FPP, com código por e-mail). Seção 29.11.
// ---------------------------------------------------------------------------

export type FormaPagamentoManualModulo = 'dinheiro' | 'deposito' | 'transferencia' | 'outro';

/** Pedido de qualquer academia, como o FPP o vê na tela de pagamento manual. */
export interface PedidoFPP extends PedidoModulo {
  codigo_academia: string;
  /** Tem cobrança aberta (ou expirada/falhada) que o FPP pode marcar como paga. */
  marcavel_manualmente: boolean;
  pagamento_manual?: boolean;
  /** Marcado à mão e depois pago também no provedor: devolução a tratar. */
  pago_em_duplicidade?: boolean;
}

interface DadosManuaisBase {
  motivo: string;
  forma_pagamento?: FormaPagamentoManualModulo;
  referencia_externa?: string;
  data_pagamento?: string;
  valor?: number;
}

export interface MarcarCobrancaManualRequest extends DadosManuaisBase {
  tipo: 'cobranca';
  pedido_id: string;
}

export interface AtribuirModuloManualRequest extends DadosManuaisBase {
  tipo: 'atribuicao';
  codigo_academia: string;
  modulo: ModuloId;
  plano: PlanoId | (string & {});
  /** Só na Gestão Acadêmica. */
  limite?: number;
  /** AAAA-MM-DD; só sem período pago em curso, não futura, até 30 dias atrás. */
  data_inicio?: string;
}

export type SolicitarPagamentoManualRequest = MarcarCobrancaManualRequest | AtribuirModuloManualRequest;

export interface PreviaPagamentoManual {
  tipo: 'cobranca' | 'atribuicao';
  codigo_academia: string;
  pedido_id: string;
  cobranca_id?: string;
  modulo?: ModuloId;
  plano?: PlanoId | (string & {});
  limite?: number;
  valor: number;
  inicio?: string;
  diferencas?: LinhaExcedente[];
}

export interface SolicitarPagamentoManualResponse {
  message: string;
  data: {
    solicitacao_id: string;
    previa: PreviaPagamentoManual;
    email_mascarado: string;
    expira_em_segundos: number;
    reenvio_em_segundos: number;
  };
}

export interface ConfirmarPagamentoManualResponse {
  message: string;
  data: { tipo: 'cobranca' | 'atribuicao'; codigo_academia: string; ja_confirmada?: boolean; pedido?: PedidoModulo };
}

/* ── Parte 26: SMS manual da academia ─────────────────────────────────────── */

export type TipoDeDestinatario = "estudante" | "encarregado" | "professor" | "secretario";

export interface UsuarioDoEnvio {
  tipo: TipoDeDestinatario;
  id: string;
}

export interface FiltrosDeEnvio {
  tipos: TipoDeDestinatario[];
  nivel?: "" | "fundamental" | "medio" | "superior";
  curso_id?: string;
  ano?: string;
  turma_id?: string;
  disciplina_id?: string;
  financeiro?: "" | "em_dia" | "em_atraso";
  servico_id?: string;
  genero?: string;
  situacao?: "" | "ativo" | "inativo";
  busca?: string;
}

export interface PedidoDeEnvioSms {
  texto: string;
  /** Pessoas escolhidas uma a uma; com elas os filtros são ignorados. */
  usuarios?: UsuarioDoEnvio[];
  filtros: FiltrosDeEnvio;
  /** Ausente: a citação é o nome de quem recebe. */
  citado?: UsuarioDoEnvio;
  envio_id?: string;
  confirmacao?: string;
}

// ── SMS agendado e mensagens automáticas (Parte 27) ───────────────────

export interface PublicoDeSms {
  filtros: FiltrosDeEnvio;
  usuarios?: UsuarioDoEnvio[];
  citado?: UsuarioDoEnvio;
}

export interface PedidoDeAgendamentoSms extends PublicoDeSms {
  texto: string;
  /** AAAA-MM-DDTHH:MM, hora de Luanda. */
  executar_em: string;
}

export type EstadoDeEnvioMarcado =
  | "agendado" | "enviando" | "enviado" | "cancelado" | "falhou" | "expirado" | "sem_destinatarios" | "nao_enviado";

export interface AgendamentoSms {
  id: string;
  executar_em: string;
  texto: string;
  publico: PublicoDeSms;
  estado: EstadoDeEnvioMarcado;
  motivo: string | null;
  total_sms: number;
}

export type GatilhoDeRegra = "diaria" | "semanal" | "mensal" | "data_fixa" | "aniversario" | "uma_vez";

export interface QuandoDaRegra {
  hora: string;
  dia_semana?: number;
  dia_mes?: number;
  mes?: number;
  data?: string;
}

export interface PublicoDoSpuri {
  academias?: { status: "" | "ativo" | "inativo"; nivel: "" | "escola" | "superior" };
  estudantes?: string[];
}

export interface PedidoDeRegraSms {
  nome: string;
  gatilho: GatilhoDeRegra;
  quando: QuandoDaRegra;
  texto: string;
  publico: PublicoDeSms | PublicoDoSpuri;
  ativa?: boolean;
}

export interface RegraSms extends PedidoDeRegraSms {
  id: string;
  ativa: boolean;
  proxima_execucao: string | null;
  ultima_execucao: { ocorrencia: string; estado: EstadoDeEnvioMarcado; motivo: string | null; total_sms: number } | null;
}

export interface ExecucaoDeRegra {
  ocorrencia: string;
  estado: EstadoDeEnvioMarcado;
  motivo: string | null;
  total_sms: number;
  ignorados: number;
}

export interface PreviaDeEnvioSms {
  total_usuarios: number;
  total_sms: number;
  total_ignorados: number;
  usuarios: (UsuarioDoEnvio & { nome: string })[];
  destinatarios: (UsuarioDoEnvio & { nome: string; telefone: string; texto: string })[];
  ignorados: (UsuarioDoEnvio & { nome: string; motivo: string })[];
  cota_disponivel: number;
  limite_diario: { teto: number; usados: number; restante: number };
  confirmacao: string;
  pode_enviar: boolean;
  motivo: string;
}
