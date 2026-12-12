// src/lib/api/facturacao-service.ts
//
// Plano de Atualizações 1, Parte 12 — Facturação com Ulemo (seção 30 da
// Documentação da API). Dois emissores, as mesmas operações:
//   - a academia (`/facturacao/...`; o secretário só consulta e emite factura);
//   - o Spuri, só para o FPP (`/admin/facturacao/...`).
// O recibo de cada pagamento (`/facturacao/recibos/...`) é de quem pagou.

import { api, fetchApiBlob, tokenStorage } from './client';
import type {
  DocumentoFacturacao,
  DocumentoFacturacaoResponse,
  EmitirFacturaRequest,
  EmitirNotaCreditoRequest,
  EmissorFacturacaoResponse,
  FiltroDocumentosFacturacao,
  ListaDocumentosFacturacao,
  ReciboDoPagamento,
  ReciboDoPagamentoResponse,
  SalvarConfiguracaoFacturacaoRequest,
  SalvarCredenciaisFacturacaoRequest,
} from '@/types/facturacao';

const opcoes = (token?: string) => ({ token: token || tokenStorage.get() || undefined });
const id = encodeURIComponent;

/** O servidor pode mandar `null` numa lista: normaliza num ponto só (regra 7 do CLAUDE.md). */
export function normalizarListaDocumentos(r: Partial<ListaDocumentosFacturacao> | null | undefined): ListaDocumentosFacturacao {
  const documentos = Array.isArray(r?.documentos) ? (r!.documentos as DocumentoFacturacao[]) : [];
  return { documentos, total: typeof r?.total === 'number' ? r.total : documentos.length };
}

function consulta(filtro: FiltroDocumentosFacturacao): string {
  const q = new URLSearchParams();
  (Object.entries(filtro) as [string, string | number | undefined][]).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Mesmas operações para os dois emissores; só a base da rota muda. */
function servicoDoEmissor(base: string) {
  return {
    /** GET .../configuracao */
    configuracao: (token?: string) => api.get<EmissorFacturacaoResponse>(`${base}/configuracao`, opcoes(token)),

    /** PUT .../configuracao — reservada à conta da academia (e ao FPP no Spuri). */
    salvarConfiguracao: (data: SalvarConfiguracaoFacturacaoRequest, token?: string) =>
      api.put<EmissorFacturacaoResponse, SalvarConfiguracaoFacturacaoRequest>(`${base}/configuracao`, data, opcoes(token)),

    /** PUT .../credenciais — o servidor valida as chaves no Ulemo antes de guardar (422 se recusadas, 503 se o Ulemo não responde). */
    salvarCredenciais: (data: SalvarCredenciaisFacturacaoRequest, token?: string) =>
      api.put<EmissorFacturacaoResponse, SalvarCredenciaisFacturacaoRequest>(`${base}/credenciais`, data, opcoes(token)),

    /** DELETE .../credenciais — apaga as chaves; os documentos já emitidos ficam. */
    removerCredenciais: (token?: string) => api.delete<EmissorFacturacaoResponse>(`${base}/credenciais`, opcoes(token)),

    /** GET .../documentos */
    listar: async (filtro: FiltroDocumentosFacturacao = {}, token?: string) =>
      normalizarListaDocumentos(await api.get<ListaDocumentosFacturacao>(`${base}/documentos${consulta(filtro)}`, opcoes(token))),

    /** GET .../documentos/:id */
    obter: (documentoId: string, token?: string) => api.get<DocumentoFacturacaoResponse>(`${base}/documentos/${id(documentoId)}`, opcoes(token)),

    /** GET .../documentos/:id/pdf — o PDF, só pela API autenticada (não há link público). */
    baixarPdf: (documentoId: string, token?: string) => fetchApiBlob(`${base}/documentos/${id(documentoId)}/pdf`, opcoes(token)),

    /** POST .../facturas — factura de uma cobrança em aberto. */
    emitirFactura: (data: EmitirFacturaRequest, token?: string) =>
      api.post<DocumentoFacturacaoResponse, EmitirFacturaRequest>(`${base}/facturas`, data, opcoes(token)),

    /** POST .../documentos/:id/emitir — emite agora um documento que esperava credenciais ou foi recusado. */
    emitir: (documentoId: string, token?: string) =>
      api.post<DocumentoFacturacaoResponse, Record<string, never>>(`${base}/documentos/${id(documentoId)}/emitir`, {}, opcoes(token)),

    /** POST .../documentos/:id/notas-credito — só sobre FT ou FR emitida; reservada à conta da academia. */
    emitirNotaCredito: (documentoId: string, data: EmitirNotaCreditoRequest, token?: string) =>
      api.post<DocumentoFacturacaoResponse, EmitirNotaCreditoRequest>(`${base}/documentos/${id(documentoId)}/notas-credito`, data, opcoes(token)),
  };
}

/** A academia (e o secretário, dentro das permissões). */
export const facturacaoService = servicoDoEmissor('/facturacao');

/** O Spuri como emissor: só o FPP. */
export const facturacaoSpuriService = servicoDoEmissor('/admin/facturacao');

/** O recibo de cada pagamento: estudante, encarregado (como o educando), academia, secretário e FPP. */
export const reciboService = {
  /** GET /facturacao/recibos/cobranca/:cobranca_id — 404 se a cobrança não é de quem pergunta. */
  daCobranca: async (cobrancaId: string, token?: string): Promise<ReciboDoPagamento> =>
    (await api.get<ReciboDoPagamentoResponse>(`/facturacao/recibos/cobranca/${id(cobrancaId)}`, opcoes(token))).recibo,

  /** GET /facturacao/recibos/cobranca/:cobranca_id/pdf — 404 enquanto o recibo não está emitido. */
  baixarPdf: (cobrancaId: string, token?: string) => fetchApiBlob(`/facturacao/recibos/cobranca/${id(cobrancaId)}/pdf`, opcoes(token)),
};
