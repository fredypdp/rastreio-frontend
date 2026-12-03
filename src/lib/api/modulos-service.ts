// src/lib/api/modulos-service.ts
//
// Plano de Atualizações, Parte 9 — módulos e assinaturas (seção 29 da
// Documentação da API).

import { api, tokenStorage } from './client';
import type {
  AssinaturaResponse,
  ConfirmarAlteracaoPrecoResponse,
  CotacaoExcedenteResponse,
  CotacaoPlanoResponse,
  DemonstracaoResponse,
  ModuloId,
  ModulosAtivosResponse,
  PlanoId,
  PrecoVigente,
  SolicitarAlteracaoPrecoRequest,
  SolicitarAlteracaoPrecoResponse,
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
export const assinaturaService = {
  /** GET /academia/modulos — Minha assinatura / Módulos. */
  minha: (token?: string) => api.get<AssinaturaResponse>('/academia/modulos', opcoes(token)),

  /** GET /academia/modulos/cotacao — preço de um plano ao preço vigente. */
  cotarPlano: (modulo: ModuloId, plano: PlanoId, limite?: number, token?: string) => {
    const q = new URLSearchParams({ modulo, plano });
    if (limite) q.set('limite', String(limite));
    return api.get<CotacaoPlanoResponse>(`/academia/modulos/cotacao?${q.toString()}`, opcoes(token));
  },

  /** GET /academia/modulos/excedente/cotacao — excedente com preços congelados. */
  cotarExcedente: (quantidade: number, token?: string) =>
    api.get<CotacaoExcedenteResponse>(`/academia/modulos/excedente/cotacao?quantidade=${quantidade}`, opcoes(token)),

  /** POST /academia/modulos/demonstracao — 15 dias gratuitos, uma única vez. */
  ativarDemonstracao: (token?: string) =>
    api.post<DemonstracaoResponse, Record<string, never>>('/academia/modulos/demonstracao', {}, opcoes(token)),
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

  /** GET /admin/academias/:codigo/modulos — limite e períodos de qualquer academia. */
  assinaturaDaAcademia: (codigo: string, token?: string) =>
    api.get<AssinaturaResponse>(`/admin/academias/${id(codigo)}/modulos`, opcoes(token)),
};
