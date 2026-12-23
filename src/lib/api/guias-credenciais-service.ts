// src/lib/api/guias-credenciais-service.ts
//
// Tarefa 52 (back Tarefa 148): guia de avaliação final (PDF) e credenciais pendentes.

import { api, fetchApiBlob, tokenStorage } from './client';
import type {
  CredenciaisPendentesResponse,
  EnviarCredenciaisPendentesResponse,
  GuiaAvaliacaoFinal,
  GuiaAvaliacaoFinalAcademiaResponse,
  GuiaAvaliacaoFinalAdminItem,
} from '@/types/guias-credenciais';

const opcoes = (token?: string) => ({ token: token || tokenStorage.get() || undefined });

const comVersao = (versao?: number) => (versao ? `?versao=${encodeURIComponent(String(versao))}` : '');

/** Guia de avaliação final — academia superior (e secretário com a permissão). */
export const guiaAvaliacaoFinalService = {
  /** GET /academia/avaliacao-final/guia — atual + versões. */
  obter: (token?: string) =>
    api.get<GuiaAvaliacaoFinalAcademiaResponse>('/academia/avaliacao-final/guia', opcoes(token)),

  /** POST /academia/avaliacao-final/guia — multipart, campo "guia" (PDF). Cada envio é uma versão nova. */
  enviar: (arquivo: File, token?: string) => {
    const form = new FormData();
    form.append('guia', arquivo);
    return api.postForm<{ message: string; data: GuiaAvaliacaoFinal }>('/academia/avaliacao-final/guia', form, opcoes(token));
  },

  /** GET /academia/avaliacao-final/guia/download[?versao=N] */
  baixar: (versao?: number, token?: string): Promise<Blob> =>
    fetchApiBlob(`/academia/avaliacao-final/guia/download${comVersao(versao)}`, opcoes(token)),
};

/** Disponibilidade da avaliação final (Plano 2, Parte 3): no superior depende do mecanismo da instituição. */
export const disponibilidadeAvaliacaoFinalService = {
  /** GET /academia/avaliacao-final/disponibilidade */
  daAcademia: (token?: string) =>
    api.get<{ disponivel: boolean; mensagem?: string }>('/academia/avaliacao-final/disponibilidade', opcoes(token)),

  /** GET /dominis/avaliacao-final/sem-mecanismo — instituições superiores sem avaliação final. */
  semMecanismo: (token?: string) =>
    api.get<{ data: { codigo_academia: string; nome: string; status: string }[]; total: number }>(
      '/dominis/avaliacao-final/sem-mecanismo',
      opcoes(token),
    ),
};

/** Guias de avaliação final — qualquer administrador do Spuri. */
export const guiasAvaliacaoFinalAdminService = {
  /** GET /dominis/avaliacao-final/guias[?codigo_academia=] */
  listar: (codigoAcademia?: string, token?: string) =>
    api.get<{ data: GuiaAvaliacaoFinalAdminItem[]; total: number }>(
      `/dominis/avaliacao-final/guias${codigoAcademia ? `?codigo_academia=${encodeURIComponent(codigoAcademia)}` : ''}`,
      opcoes(token),
    ),

  /** GET /dominis/avaliacao-final/guias/:codigo_academia/download[?versao=N] */
  baixar: (codigoAcademia: string, versao?: number, token?: string): Promise<Blob> =>
    fetchApiBlob(
      `/dominis/avaliacao-final/guias/${encodeURIComponent(codigoAcademia)}/download${comVersao(versao)}`,
      opcoes(token),
    ),
};

/** Credenciais de estudantes e encarregados cadastrados durante a demonstração. */
export const credenciaisPendentesService = {
  /** GET /academia/credenciais-pendentes — informações e lista (com ou sem o módulo pago). */
  obter: (token?: string) =>
    api.get<CredenciaisPendentesResponse>('/academia/credenciais-pendentes', opcoes(token)),

  /** POST /academia/credenciais-pendentes/enviar — só com a Gestão Acadêmica paga. Sem ids, envia todas. */
  enviar: (ids?: string[], token?: string) =>
    api.post<EnviarCredenciaisPendentesResponse, { ids?: string[] }>(
      '/academia/credenciais-pendentes/enviar',
      ids && ids.length ? { ids } : {},
      opcoes(token),
    ),
};
