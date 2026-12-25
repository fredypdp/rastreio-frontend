// src/lib/api/encarregados-service.ts
//
// Plano de Atualizações 2, Partes 9 e 15 (seção 34 da Documentação da API).

import { api, fetchApiBlob, tokenStorage } from './client';
import type { DocumentoDaConta, TipoDocumento } from '@/lib/documento-identificacao';

const opcoes = () => ({ token: tokenStorage.get() || undefined });
const id = encodeURIComponent;

export type VinculoDoEncarregado = 'atuais' | 'anteriores' | 'todos';

export interface EncarregadoNaLista {
  codigo: string;
  nome: string;
  /** Ausentes quando o vínculo com a academia terminou. */
  id?: string;
  vinculo?: 'atual' | 'anterior';
  telefone?: string;
  email?: string;
  status?: string;
  documento?: DocumentoDaConta;
  total_educandos?: number;
}

export interface EducandoDoEncarregado {
  codigo_estudante: string;
  nome: string;
  status?: string;
  codigo_academia?: string | null;
  relacao?: string | null;
  relacao_outro?: string | null;
  vinculado_em: string;
  desvinculado_em?: string | null;
  atual: boolean;
}

export interface DocumentoAResolver {
  codigo_estudante: string;
  codigo_academia?: string;
  numero: string | null;
  motivo: 'numeros_diferentes' | 'numero_de_outro_encarregado' | 'sem_encarregado' | 'sem_numero';
}

export interface EncarregadoDetalhe extends EncarregadoNaLista {
  data_nascimento?: string;
  email_verificado?: boolean;
  educandos: EducandoDoEncarregado[];
  documentos_a_resolver?: DocumentoAResolver[];
  periodos?: { inicio: string; fim?: string | null }[];
}

export interface PaginaDeEncarregados {
  data: EncarregadoNaLista[];
  total: number;
  page: number;
  limit: number;
  sem_encarregado?: DocumentoAResolver[];
}

export interface FiltrosDeEncarregados {
  busca?: string;
  vinculo?: VinculoDoEncarregado;
  documento?: '' | 'completo' | 'incompleto' | 'conflito';
  page?: number;
}

const base = (admin: boolean) => (admin ? '/dominis/encarregados' : '/academia/encarregados');

export function formDoDocumento(tipo: TipoDocumento, numero: string, documento: File): FormData {
  const form = new FormData();
  form.append('tipo', tipo);
  form.append('numero', numero.trim());
  form.append('documento', documento);
  return form;
}

export const encarregadosService = {
  listar: (admin: boolean, filtros: FiltrosDeEncarregados = {}) => {
    const q = new URLSearchParams();
    Object.entries(filtros).forEach(([k, v]) => { if (v) q.set(k, String(v)); });
    const sufixo = q.toString() ? `?${q}` : '';
    return api.get<PaginaDeEncarregados>(`${base(admin)}${sufixo}`, opcoes());
  },

  obter: (admin: boolean, codigo: string) => api.get<{ data: EncarregadoDetalhe }>(`${base(admin)}/${id(codigo)}`, opcoes()),

  baixarDocumento: (downloadUrl: string) => fetchApiBlob(downloadUrl, opcoes()),

  definirDocumento: (codigo: string, form: FormData) =>
    api.putForm<{ message: string; data: { estudantes_ativados: number } }>(`/academia/encarregados/${id(codigo)}/documento`, form, opcoes()),

  baixarMeuDocumento: () => fetchApiBlob('/encarregado/documento-identificacao', opcoes()),

  definirMeuDocumento: (form: FormData) => api.putForm<{ message: string }>('/encarregado/documento-identificacao', form, opcoes()),

  lerAceitaPassaporte: () => api.get<{ aceita_passaporte: boolean }>('/academia/configuracao/passaporte', opcoes()),

  definirAceitaPassaporte: (aceita: boolean) =>
    api.put<{ aceita_passaporte: boolean }, { aceita_passaporte: boolean }>('/academia/configuracao/passaporte', { aceita_passaporte: aceita }, opcoes()),
};
