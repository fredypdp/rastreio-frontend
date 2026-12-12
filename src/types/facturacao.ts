// src/types/facturacao.ts
//
// Plano de Atualizações 1, Parte 12 — Facturação com Ulemo (seção 30 da
// Documentação da API). O Ulemo emite facturas e recibos; não é provedor de pagamento.

/** Quem emite o documento. */
export type EmissorFacturacao = 'spuri' | 'academia';

/** FR = factura/recibo (comprovativo do pagamento), FT = factura, RC = recibo de uma factura, NC = nota de crédito. */
export type TipoDocumentoFacturacao = 'FR' | 'FT' | 'RC' | 'NC';

export type EstadoDocumentoFacturacao =
  | 'pendente'
  | 'emitindo'
  | 'emitido'
  | 'falhou'
  | 'incerto'
  | 'sem_credenciais';

export type EstadoCopiaFacturacao = 'na' | 'pendente' | 'guardado' | 'falhou';

export type EstadoEmailFacturacao = 'pendente' | 'enviado' | 'falhou' | 'sem_email_verificado';

/** O que fazer com os documentos de pagamento quando faltam credenciais Ulemo. */
export type ModoSemCredenciais = 'manual' | 'automatico';

/** Códigos de imposto do Ulemo: isento, normal (14 %), intermédio (7 %), reduzido (5 %). */
export type ImpostoFacturacao = 'ISE' | 'NOR' | 'INT' | 'RED';

export type MotivoNotaCredito = 'ANL' | 'RTF';

/** Configuração e credenciais de um emissor. As chaves nunca vêm: só a ponta mascarada. */
export interface EmissorFacturacaoView {
  contexto_tipo: EmissorFacturacao;
  codigo_academia?: string;
  modo_sem_credenciais: ModoSemCredenciais;
  imposto_codigo: ImpostoFacturacao;
  motivo_isencao?: string;
  grupo_artigo: string;
  credenciais_configuradas: boolean;
  /** false quando as chaves foram guardadas noutro ambiente (por exemplo, de teste, com o servidor em produção). */
  credenciais_validas: boolean;
  ambiente?: string;
  chave_distribuidor?: string;
  chave_comerciante?: string;
  numero_estabelecimento: string;
  id_utilizador: number;
  atualizado_em?: string;
}

export interface EmissorFacturacaoResponse {
  emissor: EmissorFacturacaoView;
}

export interface SalvarConfiguracaoFacturacaoRequest {
  modo_sem_credenciais: ModoSemCredenciais;
  imposto_codigo: ImpostoFacturacao;
  /** Obrigatório com imposto isento; proibido nos outros. */
  motivo_isencao: string;
  grupo_artigo: string;
}

export interface SalvarCredenciaisFacturacaoRequest {
  chave_distribuidor: string;
  chave_comerciante: string;
  numero_estabelecimento?: string;
  id_utilizador?: number;
}

export interface DocumentoFacturacao {
  id: string;
  emissor_tipo: EmissorFacturacao;
  codigo_academia: string;
  tipo: TipoDocumentoFacturacao;
  origem: 'pagamento' | 'acao';
  cobranca_id?: string;
  documento_origem_id?: string;
  estado: EstadoDocumentoFacturacao;
  referencia_interna: string;
  valor: number;
  cliente_nome: string;
  cliente_nif: string;
  descricao: string;
  motivo_nc?: MotivoNotaCredito;
  causa_nc?: string;
  numero?: string;
  estado_fiscal?: string;
  ambiente?: string;
  emitido_em?: string;
  tentativas: number;
  proxima_tentativa?: string;
  ultimo_erro?: string;
  backup_estado: EstadoCopiaFacturacao;
  email_estado?: EstadoEmailFacturacao;
  /** Já mascarado pelo servidor (j***@dominio). */
  email_destinatario?: string;
  criado_em: string;
  /** Soma das notas de crédito não falhadas (só em FT e FR). */
  total_creditado?: number;
}

export interface ListaDocumentosFacturacao {
  documentos: DocumentoFacturacao[];
  total: number;
}

export interface DocumentoFacturacaoResponse {
  documento: DocumentoFacturacao;
}

export interface FiltroDocumentosFacturacao {
  tipo?: TipoDocumentoFacturacao | '';
  estado?: EstadoDocumentoFacturacao | '';
  backup_estado?: EstadoCopiaFacturacao | '';
  cobranca_id?: string;
  /** Só o FPP (emissor Spuri). */
  codigo_academia?: string;
  limite?: number;
  deslocamento?: number;
}

export interface EmitirFacturaRequest {
  cobranca_id: string;
  /** AAAA-MM-DD; sem ele, hoje + 30 dias. */
  data_vencimento?: string;
}

export interface EmitirNotaCreditoRequest {
  valor: number;
  motivo: MotivoNotaCredito;
  /** No máximo 60 caracteres. */
  causa: string;
}

/** O recibo de um pagamento, como o vê quem pagou. Nunca traz erros internos. */
export interface ReciboDoPagamento {
  disponivel: boolean;
  id?: string;
  tipo?: TipoDocumentoFacturacao;
  numero?: string;
  estado: 'emitido' | 'em_processamento' | 'indisponivel';
  emitido_em?: string;
  emissor?: EmissorFacturacao;
}

export interface ReciboDoPagamentoResponse {
  recibo: ReciboDoPagamento;
}
