// src/app/(painel)/estudantes/cadastrar/massaPayload.ts
import type { CriarEstudanteRequest } from '@/types/api';
import type { BlocoEncarregado } from '@/types/contas';
import type { ContextoModelo, EstudanteBulkRow } from './massaTypes';
import { normalizarPassaporte } from '@/lib/documento-identificacao';

/**
 * Converte uma linha da planilha (já validada) e o contexto do modelo
 * (nível, curso, ano acadêmico) no payload textual esperado pela API de
 * cadastro em massa sem arquivos (`com_arquivo: false`).
 */
export function construirPayloadEstudante(linha: EstudanteBulkRow, contexto: ContextoModelo): CriarEstudanteRequest {
  const isSuperior = contexto.nivel === 'superior';
  const isMedio = contexto.nivel === 'medio';
  const isFundamental = contexto.nivel === 'fundamental';

  return {
    nome: linha.nome.trim(),
    genero: linha.genero.trim().toLowerCase() as CriarEstudanteRequest['genero'],
    data_nascimento: linha.dataNascimentoIso as string,
    email: linha.email.trim() || undefined,
    telefone: linha.telefone.replace(/\D/g, '') || undefined,
    telefone_encarregado: linha.telefoneEncarregado.replace(/\D/g, '') || undefined,
    bilhete_identidade: linha.bilheteIdentidade.trim() ? linha.bilheteIdentidade.trim().toUpperCase() : undefined,
    passaporte: linha.passaporte?.trim() ? normalizarPassaporte(linha.passaporte) : undefined,
    ano_escolar_fundamental: isFundamental ? contexto.anoAcademico : undefined,
    ano_escolar_medio: isMedio ? contexto.anoAcademico : undefined,
    curso_medio_id: isMedio ? contexto.cursoId : undefined,
    ano_superior: isSuperior ? contexto.anoAcademico : undefined,
    curso_superior_id: isSuperior ? contexto.cursoId : undefined,
    codigo_turma: contexto.modoCadastro === 'turma' ? contexto.codigoTurma : undefined,
    // Parte 5: no nível escolar o encarregado vai no bloco "encarregado". Telefone sempre que
    // houver; os dados pessoais só quando preenchidos (encarregado já existente não precisa deles).
    encarregado: isSuperior ? undefined : construirBlocoEncarregado(linha),
  };
}

function construirBlocoEncarregado(linha: EstudanteBulkRow): BlocoEncarregado | undefined {
  const telefone = linha.telefoneEncarregado.replace(/\D/g, '');
  if (!telefone) return undefined;
  const relacao = linha.encarregadoRelacao.trim().toLowerCase();
  return {
    telefone,
    nome: linha.encarregadoNome.trim() || undefined,
    genero: (linha.encarregadoGenero.trim().toLowerCase() || undefined) as BlocoEncarregado['genero'],
    data_nascimento: linha.encarregadoDataNascimentoIso || undefined,
    email: linha.encarregadoEmail.trim() || undefined,
    relacao: (relacao || undefined) as BlocoEncarregado['relacao'],
    relacao_outro: relacao === 'outro' ? linha.encarregadoRelacaoOutro.trim() || undefined : undefined,
    bilhete_identidade: linha.bilheteIdentidadeEncarregado.trim().toUpperCase() || undefined,
    passaporte: linha.passaporteEncarregado?.trim() ? normalizarPassaporte(linha.passaporteEncarregado) : undefined,
  };
}
