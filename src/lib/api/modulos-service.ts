// src/lib/api/modulos-service.ts
//
// Plano de Atualizações, Parte 9 — módulos e assinaturas (seção 29 da
// Documentação da API) e Parte 10 — contratação paga e excedente (seção 29.10).

import { api, tokenStorage } from './client';
import {
  normalizarAssinatura,
  normalizarCotacaoExcedente,
  normalizarDemonstracao,
  normalizarMetodos,
  normalizarPedidos,
} from './modulos-normalizar';
import type {
  AgendamentoSms,
  ExecucaoDeRegra,
  PedidoDeAgendamentoSms,
  PedidoDeRegraSms,
  RegraSms,
  CotaSmsResponse,
  SaldoSmsSpuriResponse,
  PedidoDeEnvioSms,
  PreviaDeEnvioSms,
  AssinaturaResponse,
  ComprarExcedenteRequest,
  ConfirmarAlteracaoPrecoResponse,
  ContratarModuloRequest,
  CotacaoExcedenteResponse,
  ConfirmarPagamentoManualResponse,
  CotacaoPlanoResponse,
  DemonstracaoResponse,
  ExcedenteSemPagamentoResponse,
  MetodosPagamentoModulosResponse,
  ModuloId,
  ModulosAtivosResponse,
  PedidoCriadoResponse,
  PedidoFPP,
  PedidoResponse,
  PedidosResponse,
  PlanoId,
  PrecoVigente,
  SolicitarAlteracaoPrecoRequest,
  SolicitarAlteracaoPrecoResponse,
  SolicitarPagamentoManualRequest,
  SolicitarPagamentoManualResponse,
  VersaoPreco,
} from '@/types/modulos';

const opcoes = (token?: string) => ({ token: token || tokenStorage.get() || undefined });
const id = encodeURIComponent;

/** Qualquer perfil: o que está ativo na academia onde o usuário atua. */
export const modulosService = {
  /** GET /modulos/ativos */
  ativos: (token?: string) => api.get<ModulosAtivosResponse>('/modulos/ativos', opcoes(token)),
};

/** Reservado à academia (o secretário recebe 403 ACAO_RESERVADA_A_ACADEMIA). */
/** Regra 7: lista que o servidor pode mandar `null` normaliza-se aqui. */
function normalizarCota(r: CotaSmsResponse): CotaSmsResponse {
  return { data: { ...r.data, extrato: r.data.extrato ?? [], pacotes: r.data.pacotes ?? [] } };
}

export const assinaturaService = {
  /** GET /academia/modulos — Minha assinatura / Módulos. */
  minha: async (token?: string) => normalizarAssinatura(await api.get<AssinaturaResponse>('/academia/modulos', opcoes(token))),

  /** GET /academia/modulos/cotacao — preço de um plano ao preço vigente. */
  cotarPlano: (modulo: ModuloId, plano: PlanoId, limite?: number, token?: string) => {
    const q = new URLSearchParams({ modulo, plano });
    if (limite) q.set('limite', String(limite));
    return api.get<CotacaoPlanoResponse>(`/academia/modulos/cotacao?${q.toString()}`, opcoes(token));
  },

  /** GET /academia/modulos/excedente/cotacao — excedente com preços congelados. */
  cotarExcedente: async (quantidade: number, token?: string) =>
    normalizarCotacaoExcedente(await api.get<CotacaoExcedenteResponse>(`/academia/modulos/excedente/cotacao?quantidade=${quantidade}`, opcoes(token))),

  /** POST /academia/modulos/demonstracao — 15 dias gratuitos, uma única vez. */
  ativarDemonstracao: async (token?: string) =>
    normalizarDemonstracao(await api.post<DemonstracaoResponse, Record<string, never>>('/academia/modulos/demonstracao', {}, opcoes(token))),

  /** GET /academia/modulos/pagamento — o que a academia pode usar para pagar o Spuri. */
  metodosPagamento: async (token?: string) =>
    normalizarMetodos(await api.get<MetodosPagamentoModulosResponse>('/academia/modulos/pagamento', opcoes(token))),

  /**
   * POST /academia/modulos/contratacoes — cria o pedido ao preço vigente e emite a cobrança.
   * O módulo só ativa quando o pagamento é confirmado. 409 `pedido_pendente`: já há outro pedido aberto do módulo.
   */
  contratar: (data: ContratarModuloRequest, token?: string) =>
    api.post<PedidoCriadoResponse, ContratarModuloRequest>('/academia/modulos/contratacoes', data, opcoes(token)),

  /** POST /academia/modulos/excedente — cobrança única do excedente de estudantes. */
  comprarExcedente: (data: ComprarExcedenteRequest, token?: string) =>
    api.post<PedidoCriadoResponse | ExcedenteSemPagamentoResponse, ComprarExcedenteRequest>('/academia/modulos/excedente', data, opcoes(token)),

  /** GET /academia/modulos/pedidos — do mais recente ao mais antigo (máx. 50 por página). */
  listarPedidos: async (limit = 20, offset = 0, token?: string) =>
    normalizarPedidos(await api.get<PedidosResponse>(`/academia/modulos/pedidos?limit=${limit}&offset=${offset}`, opcoes(token))),

  /** GET /academia/modulos/pedidos/:id — com `atualizar`, pergunta ao provedor e aplica o pagamento se já foi confirmado. */
  obterPedido: (pedidoId: string, atualizar = false, token?: string) =>
    api.get<PedidoResponse>(`/academia/modulos/pedidos/${id(pedidoId)}${atualizar ? '?atualizar=true' : ''}`, opcoes(token)),

  /** POST /academia/modulos/pedidos/:id/cancelar — 409 `pedido_ja_pago` se já foi pago ou há pagamento em andamento. */
  cancelarPedido: (pedidoId: string, motivo?: string, token?: string) =>
    api.post<PedidoResponse, { motivo?: string }>(`/academia/modulos/pedidos/${id(pedidoId)}/cancelar`, { motivo }, opcoes(token)),
};

/** Só FPP. */
export const modulosAdminService = {
  /** GET /admin/modulos/precos */
  listarPrecos: (token?: string) => api.get<{ data: PrecoVigente[] }>('/admin/modulos/precos', opcoes(token)),

  /** GET /admin/modulos/precos/:chave/versoes */
  listarVersoes: (chave: string, limit = 50, offset = 0, token?: string) =>
    api.get<{ data: VersaoPreco[] }>(`/admin/modulos/precos/${id(chave)}/versoes?limit=${limit}&offset=${offset}`, opcoes(token)),

  /** POST /admin/modulos/precos/alteracoes — envia o código por e-mail; o preço ainda não muda. */
  solicitarAlteracao: (data: SolicitarAlteracaoPrecoRequest, token?: string) =>
    api.post<SolicitarAlteracaoPrecoResponse, SolicitarAlteracaoPrecoRequest>('/admin/modulos/precos/alteracoes', data, opcoes(token)),

  /** POST /admin/modulos/precos/alteracoes/:id/confirmar — com o código, cria a nova versão. */
  confirmarAlteracao: (alteracaoId: string, codigo: string, token?: string) =>
    api.post<ConfirmarAlteracaoPrecoResponse, { codigo: string }>(`/admin/modulos/precos/alteracoes/${id(alteracaoId)}/confirmar`, { codigo }, opcoes(token)),

  /** GET /admin/modulos/pagamentos-manuais/pedidos — pedidos de qualquer academia (Parte 11). */
  listarPedidosPagamentoManual: (codigoAcademia?: string, limite = 100, token?: string) =>
    api.get<{ data: PedidoFPP[] }>(
      `/admin/modulos/pagamentos-manuais/pedidos?limite=${limite}${codigoAcademia ? `&codigo_academia=${id(codigoAcademia)}` : ''}`,
      opcoes(token),
    ),

  /** POST /admin/modulos/pagamentos-manuais/solicitacoes — valida e envia o código por e-mail; nada muda ainda. */
  solicitarPagamentoManual: (data: SolicitarPagamentoManualRequest, token?: string) =>
    api.post<SolicitarPagamentoManualResponse, SolicitarPagamentoManualRequest>('/admin/modulos/pagamentos-manuais/solicitacoes', data, opcoes(token)),

  /** POST /admin/modulos/pagamentos-manuais/solicitacoes/:id/confirmar — com o código, marca como pago e ativa o módulo. */
  confirmarPagamentoManual: (solicitacaoId: string, codigo: string, token?: string) =>
    api.post<ConfirmarPagamentoManualResponse, { codigo: string }>(`/admin/modulos/pagamentos-manuais/solicitacoes/${id(solicitacaoId)}/confirmar`, { codigo }, opcoes(token)),

  /** GET /admin/academias/:codigo/modulos — limite e períodos de qualquer academia. */
  assinaturaDaAcademia: (codigo: string, token?: string) =>
    api.get<AssinaturaResponse>(`/admin/academias/${id(codigo)}/modulos`, opcoes(token)),
};

/** Cota de SMS (Parte 23). */
export const cotaSmsService = {
  /** GET /academia/comunicacao/cota — saldo, extrato e pacotes da academia. */
  daAcademia: async (offset = 0) => normalizarCota(await api.get<CotaSmsResponse>(`/academia/comunicacao/cota?limit=20&offset=${offset}`, opcoes())),

  /** GET /admin/comunicacao/cota-spuri — só FPP; consulta o provedor. */
  doSpuri: async (offset = 0): Promise<SaldoSmsSpuriResponse> => {
    const r = await api.get<SaldoSmsSpuriResponse>(`/admin/comunicacao/cota-spuri?limit=20&offset=${offset}`, opcoes());
    return { data: { ...r.data, extrato: r.data.extrato ?? [], carregamentos: r.data.carregamentos ?? [] } };
  },
};

/** Parte 26 — SMS manual da academia: prévia e envio confirmado. */
const AGENDAMENTOS = '/academia/comunicacao/sms/agendamentos';

/** SMS agendado (Parte 27). */
export const agendamentoSmsService = {
  listar: async (): Promise<AgendamentoSms[]> =>
    ((await api.get<{ data: AgendamentoSms[] | null }>(AGENDAMENTOS, opcoes())).data ?? []),
  criar: async (pedido: PedidoDeAgendamentoSms): Promise<void> => {
    await api.post<unknown, PedidoDeAgendamentoSms>(AGENDAMENTOS, pedido, opcoes());
  },
  atualizar: async (agendamento: string, pedido: PedidoDeAgendamentoSms): Promise<void> => {
    await api.put<unknown, PedidoDeAgendamentoSms>(`${AGENDAMENTOS}/${id(agendamento)}`, pedido, opcoes());
  },
  cancelar: async (agendamento: string): Promise<void> => {
    await api.delete(`${AGENDAMENTOS}/${id(agendamento)}`, opcoes());
  },
};

/** Regras automáticas (Parte 27): as da instituição e as do Spuri. */
export function regrasSmsService(dono: 'academia' | 'spuri') {
  const base = `/${dono === 'spuri' ? 'admin' : 'academia'}/comunicacao/sms/regras`;
  return {
    listar: async (): Promise<RegraSms[]> => ((await api.get<{ data: RegraSms[] | null }>(base, opcoes())).data ?? []),
    criar: async (pedido: PedidoDeRegraSms): Promise<void> => {
      await api.post<unknown, PedidoDeRegraSms>(base, pedido, opcoes());
    },
    atualizar: async (regra: string, pedido: PedidoDeRegraSms): Promise<void> => {
      await api.put<unknown, PedidoDeRegraSms>(`${base}/${id(regra)}`, pedido, opcoes());
    },
    mudarEstado: async (regra: string, ativa: boolean): Promise<void> => {
      await api.put<unknown, { ativa: boolean }>(`${base}/${id(regra)}/estado`, { ativa }, opcoes());
    },
    apagar: async (regra: string): Promise<void> => {
      await api.delete(`${base}/${id(regra)}`, opcoes());
    },
    execucoes: async (regra: string): Promise<ExecucaoDeRegra[]> =>
      ((await api.get<{ data: ExecucaoDeRegra[] | null }>(`${base}/${id(regra)}/execucoes`, opcoes())).data ?? []),
  };
}

export const envioSmsService = {
  previa: async (pedido: PedidoDeEnvioSms): Promise<PreviaDeEnvioSms> =>
    (await api.post<{ data: PreviaDeEnvioSms }, PedidoDeEnvioSms>('/academia/comunicacao/sms/previa', pedido, opcoes())).data,
  enviar: async (pedido: PedidoDeEnvioSms): Promise<{ enfileirados: number; ignorados: number; repetido: boolean }> =>
    (await api.post<{ data: { enfileirados: number; ignorados: number; repetido: boolean } }, PedidoDeEnvioSms>('/academia/comunicacao/sms/envios', pedido, opcoes())).data,
};
