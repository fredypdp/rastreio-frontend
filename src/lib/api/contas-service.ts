// src/lib/api/contas-service.ts
//
// Plano de Atualizações, Partes 4 e 5 — secretários (seção 26), professores
// (seção 27) e encarregados (seção 28 da Documentação da API).

import { api, tokenStorage } from './client';
import type { Sumario, CorrigirFaltaRequest, CorrigirNotaRequest, RegistrarFaltasRequest, RegistrarNotasRequest, RegistrarNotaResponse, CorrigirFaltaResponse, CorrigirNotaResponse } from '@/types/api';
import type { AsyncBatchResponse } from './job-service';
import type {
  BlocoEncarregado,
  BuscarEncarregadoResponse,
  CategoriaNotaProfessor,
  CriarContaResponse,
  CriarProfessorRequest,
  CriarSecretarioRequest,
  EditarContaRequest,
  EstudanteDaTurmaProfessor,
  FaltaConsultaProfessor,
  ListaEducandosResponse,
  ListaProfessoresResponse,
  ListaSecretariosResponse,
  MeuVinculoProfessor,
  MinhaTurmaProfessor,
  NotaConsultaProfessor,
  NovaDisciplinaProfessor,
  ProfessoresDaTurmaResponse,
  PermissaoCatalogo,
  ProfessorComVinculos,
  RelacaoEncarregado,
  TrocarEncarregadoResponse,
  VinculoProfessor,
  ContaPessoaResumo,
} from '@/types/contas';
import type { ReenviarCredenciaisResponse } from '@/types/api';

const opcoes = (token?: string) => ({ token: token || tokenStorage.get() || undefined });
const id = encodeURIComponent;

/** Secretários: ações RESERVADAS à academia (o secretário recebe 403 ACAO_RESERVADA_A_ACADEMIA). */
export const secretarioService = {
  /** GET /academia/permissoes — catálogo que a academia pode conceder. */
  listarPermissoes: (token?: string) => api.get<{ data: PermissaoCatalogo[] }>('/academia/permissoes', opcoes(token)),

  /** POST /academia/secretarios — gera SCnnnnnn e envia a senha temporária por SMS. */
  criar: (data: CriarSecretarioRequest, token?: string) =>
    api.post<CriarContaResponse, CriarSecretarioRequest>('/academia/secretarios', data, opcoes(token)),

  listar: (token?: string) => api.get<ListaSecretariosResponse>('/academia/secretarios', opcoes(token)),

  obter: (secretarioId: string, token?: string) =>
    api.get<{ data: ContaPessoaResumo }>(`/academia/secretarios/${id(secretarioId)}`, opcoes(token)),

  /** PUT /academia/secretarios/:id — dados e/ou permissões. */
  editar: (secretarioId: string, data: EditarContaRequest, token?: string) =>
    api.put<{ message: string }, EditarContaRequest>(`/academia/secretarios/${id(secretarioId)}`, data, opcoes(token)),

  ativar: (secretarioId: string, token?: string) =>
    api.put<{ message: string }>(`/academia/secretarios/${id(secretarioId)}/ativar`, undefined, opcoes(token)),

  desativar: (secretarioId: string, motivo?: string, token?: string) =>
    api.put<{ message: string }, { motivo?: string }>(`/academia/secretarios/${id(secretarioId)}/desativar`, motivo ? { motivo } : undefined, opcoes(token)),

  eliminar: (secretarioId: string, motivo?: string, token?: string) =>
    api.delete<{ message: string }, { motivo?: string }>(`/academia/secretarios/${id(secretarioId)}`, motivo ? { motivo } : undefined, opcoes(token)),

  /**
   * POST /secretarios/:id/credenciais/reenviar (Tarefa 152 do back-end) — só a academia (nunca outro secretário).
   * Nova senha temporária por e-mail (se a conta tem e-mail) ou SMS; invalida as sessões; 429 dentro de 10 minutos.
   */
  reenviarCredenciais: (secretarioId: string, token?: string) =>
    api.post<ReenviarCredenciaisResponse>(`/secretarios/${id(secretarioId)}/credenciais/reenviar`, undefined, opcoes(token)),
};

/** Professores: academia, ou secretário com professores.ver / professores.gerir. */
export const professorService = {
  criar: (data: CriarProfessorRequest, token?: string) =>
    api.post<CriarContaResponse, CriarProfessorRequest>('/academia/professores', data, opcoes(token)),

  listar: (token?: string) => api.get<ListaProfessoresResponse>('/academia/professores', opcoes(token)),

  obter: (professorId: string, token?: string) =>
    api.get<{ data: ProfessorComVinculos }>(`/academia/professores/${id(professorId)}`, opcoes(token)),

  editar: (professorId: string, data: EditarContaRequest, token?: string) =>
    api.put<{ message: string }, EditarContaRequest>(`/academia/professores/${id(professorId)}`, data, opcoes(token)),

  ativar: (professorId: string, token?: string) =>
    api.put<{ message: string }>(`/academia/professores/${id(professorId)}/ativar`, undefined, opcoes(token)),

  desativar: (professorId: string, motivo?: string, token?: string) =>
    api.put<{ message: string }, { motivo?: string }>(`/academia/professores/${id(professorId)}/desativar`, motivo ? { motivo } : undefined, opcoes(token)),

  eliminar: (professorId: string, motivo?: string, token?: string) =>
    api.delete<{ message: string }, { motivo?: string }>(`/academia/professores/${id(professorId)}`, motivo ? { motivo } : undefined, opcoes(token)),

  /** POST /academia/professores/:id/disciplinas — habilita o professor a lecionar a matéria naquele ano acadêmico. */
  atribuirDisciplina: (professorId: string, data: NovaDisciplinaProfessor, token?: string) =>
    api.post<{ message: string; data: { id: string; professor_id: string; materia_id: string; ano_academico: string } }, NovaDisciplinaProfessor>(
      `/academia/professores/${id(professorId)}/disciplinas`, data, opcoes(token)),

  /** DELETE /academia/professores/:id/disciplinas/:disciplina_id — 409 enquanto ele ainda leciona a matéria naquele ano. */
  removerDisciplina: (professorId: string, disciplinaId: string, token?: string) =>
    api.delete<{ message: string }>(`/academia/professores/${id(professorId)}/disciplinas/${id(disciplinaId)}`, opcoes(token)),

  removerVinculo: (professorId: string, vinculoId: string, token?: string) =>
    api.delete<{ message: string }>(`/academia/professores/${id(professorId)}/vinculos/${id(vinculoId)}`, opcoes(token)),

  /**
   * POST /professores/:id/credenciais/reenviar (Tarefa 152 do back-end) — a academia, ou o secretário com
   * `professores.gerir`. Nova senha temporária por SMS (por e-mail na demonstração gratuita).
   */
  reenviarCredenciais: (professorId: string, token?: string) =>
    api.post<ReenviarCredenciaisResponse>(`/professores/${id(professorId)}/credenciais/reenviar`, undefined, opcoes(token)),
};

/** Professores da turma (gestão de turma, Tarefa 150 do back-end): quem leciona cada matéria da turma. */
export const turmaProfessoresService = {
  listar: (codigoTurma: string, token?: string) =>
    api.get<ProfessoresDaTurmaResponse>(`/academia/turma/${id(codigoTurma)}/professores`, opcoes(token)),

  /** `professorId` nulo tira o professor da matéria nesta turma. */
  definir: (codigoTurma: string, materiaId: string, professorId: string | null, token?: string) =>
    api.put<{ message: string }, { professor_id: string | null }>(
      `/academia/turma/${id(codigoTurma)}/professores/${id(materiaId)}`, { professor_id: professorId }, opcoes(token)),
};

const DATA_API = /^\d{4}-\d{2}-\d{2}$/;

/** Confere data AAAA-MM-DD e quantidade >= 1 antes de enviar a falta (o servidor confere de novo). */
function prepararFalta(data: RegistrarFaltasRequest): RegistrarFaltasRequest {
  const dia = data.data?.trim();
  if (!dia || !DATA_API.test(dia)) throw new Error('Data da falta deve estar no formato AAAA-MM-DD');
  if (!Number.isFinite(data.quantidade) || data.quantidade < 1) throw new Error('Quantidade deve ser maior ou igual a 1');
  return {
    ...data,
    codigo_estudante: data.codigo_estudante?.trim(),
    materia_disciplinar_id: data.materia_disciplinar_id?.trim(),
    data: dia,
    observacao: data.observacao?.trim() || undefined,
  };
}

/**
 * Área do professor. Consulta (filtrada pelos vínculos ativos) e, desde o Plano 2 (Parte 2), é aqui —
 * e só aqui — que se lança, corrige e remove nota e falta: a academia e o secretário apenas consultam.
 * O servidor exige vínculo ativo turma + matéria com o estudante; sem vínculo responde 403.
 */
export const professorAreaService = {
  meusVinculos: (token?: string) => api.get<{ data: MeuVinculoProfessor[]; total: number }>('/professor/vinculos', opcoes(token)),

  minhasTurmas: (token?: string) => api.get<{ data: MinhaTurmaProfessor[]; total: number }>('/professor/turmas', opcoes(token)),

  estudantesDaTurma: (codigoTurma: string, token?: string) =>
    api.get<{ data: EstudanteDaTurmaProfessor[]; total: number }>(`/professor/turmas/${id(codigoTurma)}/estudantes`, opcoes(token)),

  notasDaTurma: (codigoTurma: string, filtros?: { materia_id?: string; ano_lectivo?: string }, token?: string) =>
    api.get<{ data: NotaConsultaProfessor[]; total: number }>(`/professor/turmas/${id(codigoTurma)}/notas${consulta(filtros)}`, opcoes(token)),

  faltasDaTurma: (codigoTurma: string, filtros?: { materia_id?: string; ano_lectivo?: string }, token?: string) =>
    api.get<{ data: FaltaConsultaProfessor[]; total: number }>(`/professor/turmas/${id(codigoTurma)}/faltas${consulta(filtros)}`, opcoes(token)),

  /** Categorias de nota que o professor pode usar (fixas na escola; configuradas pela academia no superior). */
  categoriasNota: (token?: string) =>
    api.get<{ categorias: CategoriaNotaProfessor[]; total: number }>('/professor/categorias-nota', opcoes(token)),

  /** GET /professor/sumarios — só de matérias a que ele tem vínculo (materia_id é obrigatório). */
  sumarios: (filtros: { materia_id: string; periodo?: string; ano_academico?: string }, token?: string) =>
    api.get<{ sumarios: Sumario[] }>(`/professor/sumarios${consulta(filtros)}`, opcoes(token)),

  /** POST /professor/notas */
  registrarNota: (data: RegistrarNotasRequest, token?: string) => api.post<RegistrarNotaResponse>('/professor/notas', data, opcoes(token)),

  /** PATCH /professor/notas/:id — o motivo é obrigatório. */
  corrigirNota: (notaId: string, data: CorrigirNotaRequest, token?: string) =>
    api.patch<CorrigirNotaResponse, CorrigirNotaRequest>(`/professor/notas/${id(notaId)}`, data, opcoes(token)),

  /** DELETE /professor/notas/:id — a nota sai da tela; o histórico fica no registro. O motivo é obrigatório. */
  removerNota: (notaId: string, motivo: string, token?: string) =>
    api.delete<{ message: string; id: string }, { motivo: string }>(`/professor/notas/${id(notaId)}`, { motivo }, opcoes(token)),

  /** POST /professor/notas/async — lote; acompanhe pelo hook useAsyncBatch. */
  registrarNotasEmLote: (data: RegistrarNotasRequest[], token?: string) =>
    api.post<AsyncBatchResponse>('/professor/notas/async', data, opcoes(token)),

  /** POST /professor/faltas */
  registrarFalta: (data: RegistrarFaltasRequest, token?: string) =>
    api.post<{ message: string; estudante: string; materia: string; quantidade: number; ano_academico: string }>('/professor/faltas', prepararFalta(data), opcoes(token)),

  /** PATCH /professor/faltas/:id — o motivo é obrigatório. */
  corrigirFalta: (faltaId: string, data: CorrigirFaltaRequest, token?: string) =>
    api.patch<CorrigirFaltaResponse, CorrigirFaltaRequest>(`/professor/faltas/${id(faltaId)}`, data, opcoes(token)),

  /** DELETE /professor/faltas/:id — a falta sai da tela; o histórico fica no registro. O motivo é obrigatório. */
  removerFalta: (faltaId: string, motivo: string, token?: string) =>
    api.delete<{ message: string; id: string }, { motivo: string }>(`/professor/faltas/${id(faltaId)}`, { motivo }, opcoes(token)),

  /** PUT /professor/faltas/:id/desvincular-sumario */
  desvincularSumarioFalta: (faltaId: string, token?: string) =>
    api.put<{ message: string; id: string }>(`/professor/faltas/${id(faltaId)}/desvincular-sumario`, {}, opcoes(token)),

  /** POST /professor/faltas/async — lote. */
  registrarFaltasEmLote: (data: RegistrarFaltasRequest[], token?: string) =>
    api.post<AsyncBatchResponse>('/professor/faltas/async', data.map(prepararFalta), opcoes(token)),
};

function consulta(filtros?: Record<string, string | undefined>): string {
  if (!filtros) return '';
  const q = new URLSearchParams();
  Object.entries(filtros).forEach(([k, v]) => {
    if (v) q.set(k, v);
  });
  const texto = q.toString();
  return texto ? `?${texto}` : '';
}

/** Encarregado: rotas da própria conta e rotas de academia/estudante ligadas a ele. */
export const encarregadoService = {
  /**
   * POST /encarregados/:id/credenciais/reenviar (Tarefa 152 do back-end) — a academia (só se TODOS os educandos
   * dele são dela), o secretário com `estudantes.credenciais`, ou adm/fpp (só encarregado sem educando em
   * academia). `:id` é o `id` da conta. 403 `reenvio_indisponivel` = fora do alcance; SMS por conta do Spuri,
   * barrado na demonstração (403 `recurso_indisponivel`). Ainda sem tela: entra na página Encarregados (Parte 15 do Plano 2).
   */
  reenviarCredenciais: (encarregadoId: string, token?: string) =>
    api.post<ReenviarCredenciaisResponse>(`/encarregados/${id(encarregadoId)}/credenciais/reenviar`, undefined, opcoes(token)),

  /** GET /encarregado/educandos */
  listarEducandos: (token?: string) => api.get<ListaEducandosResponse>('/encarregado/educandos', opcoes(token)),

  /** PUT /encarregado/educandos/:codigo/relacao */
  atualizarRelacao: (codigoEstudante: string, data: { relacao?: RelacaoEncarregado; relacao_outro?: string }, token?: string) =>
    api.put<{ message: string }, { relacao?: RelacaoEncarregado; relacao_outro?: string }>(`/encarregado/educandos/${id(codigoEstudante)}/relacao`, data, opcoes(token)),

  /** GET /academia/encarregados/buscar — confirma se o encarregado já existe (telefone, e-mail, BI ou passaporte). */
  buscar: (filtro: { telefone?: string; email?: string; bilhete_identidade?: string; passaporte?: string }, token?: string) =>
    api.get<BuscarEncarregadoResponse>(`/academia/encarregados/buscar${consulta(filtro)}`, opcoes(token)),

  /**
   * PUT /academia/estudante/:codigo/encarregado — troca o encarregado (academia, ou secretário com estudantes.dados).
   * Com o PDF do documento (Parte 9) o pedido vai em multipart, com os campos `encarregado_*`.
   */
  trocar: (codigoEstudante: string, encarregado: BlocoEncarregado, arquivo?: File, token?: string) => {
    const url = `/academia/estudante/${id(codigoEstudante)}/encarregado`;
    if (!arquivo) return api.put<TrocarEncarregadoResponse, { encarregado: BlocoEncarregado }>(url, { encarregado }, opcoes(token));
    const form = new FormData();
    Object.entries(encarregado).forEach(([k, v]) => { if (v) form.append(`encarregado_${k}`, String(v)); });
    form.append(encarregado.passaporte ? 'passaporte_encarregado' : 'bi_encarregado', arquivo);
    return api.putForm<TrocarEncarregadoResponse>(url, form, opcoes(token));
  },

  /** DELETE /estudante/encarregado — o estudante só se desvincula depois de concluir o nível escolar. */
  desvincularDoEstudante: (token?: string) => api.delete<{ message: string }>('/estudante/encarregado', opcoes(token)),
};
