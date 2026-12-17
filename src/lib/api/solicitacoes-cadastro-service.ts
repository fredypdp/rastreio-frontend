// src/lib/api/solicitacoes-cadastro-service.ts
//
// Tarefa 53 (back-end Tarefa 150) — solicitações de cadastro de academia (só o administrador FPP).
import { api, fetchApiBlob, tokenStorage } from './client';

export interface SolicitacaoCadastroAcademia {
  id: string;
  status: 'pendente' | 'aprovada' | 'reprovada';
  nivel: 'escola' | 'superior';
  type: 'public' | 'private';
  nome: string;
  nif: string;
  provincia: string;
  endereco: string;
  telefone: string | null;
  email: string;
  website: string | null;
  nivel_escolar: string | null;
  criada_em: string;
  analisada_por: string | null;
  analisada_em: string | null;
  motivo_reprovacao: string | null;
  codigo_academia: string | null;
  documento_nif_anexado: boolean;
}

const opcoes = (token?: string) => ({ token: token || tokenStorage.get() || undefined });

export const solicitacoesCadastroService = {
  listar: (status?: string, token?: string) =>
    api.get<{ data: SolicitacaoCadastroAcademia[]; total: number }>(
      `/dominis/solicitacoes-cadastro-academia${status ? `?status=${encodeURIComponent(status)}` : ''}`, opcoes(token)),

  /** Aprova: cria a academia já ativa com a senha que quem pediu definiu. */
  aprovar: (id: string, token?: string) =>
    api.put<{ message: string; codigo_academia: string; senha_definida_pela_academia: boolean }, Record<string, never>>(
      `/dominis/solicitacoes-cadastro-academia/${encodeURIComponent(id)}/aprovar`, {}, opcoes(token)),

  reprovar: (id: string, motivo: string, token?: string) =>
    api.put<{ message: string }, { motivo: string }>(
      `/dominis/solicitacoes-cadastro-academia/${encodeURIComponent(id)}/reprovar`, { motivo }, opcoes(token)),

  baixarDocumento: (id: string, token?: string): Promise<Blob> =>
    fetchApiBlob(`/dominis/solicitacoes-cadastro-academia/${encodeURIComponent(id)}/alvara`, opcoes(token)),
};
