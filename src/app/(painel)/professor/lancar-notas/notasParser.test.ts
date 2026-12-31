// @vitest-environment node
// Plano 2, Parte 2: a planilha de notas passou da academia para o professor. O analisador é o mesmo; aqui se
// confere o caminho do professor (turmas e estudantes dos vínculos dele, código da academia do perfil dele).
import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { analisarPlanilhaNotas } from './notasParser';
import type { Turma, EstudanteDetalhado } from '@/types/api';

function planilha(meta: Record<string, string>, linhas: string[][]): File {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Nome', 'Código do Estudante', 'Valor da Nota'], ...linhas]), 'Notas');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['chave', 'valor'], ...Object.entries(meta)]), '_meta');
  const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new File([buffer], 'modelo.xlsx');
}

const meta = {
  codigo_academia: 'ACAD01', nivel: 'fundamental', ano_academico: '6_ano_fundamental', codigo_turma: 'T6A', periodo: '1_trimestre',
  materia_disciplinar_id: 'm1', materia_nome: 'Matemática', categoria: 'nota_professor', categoria_nome: 'Nota do professor', tipo_nota: 'escolar',
};
const turmas = [{ codigo_turma: 'T6A', status: 'ativo' }] as unknown as Turma[];
const estudantes = [{ codigo_estudante: '0000001' }, { codigo_estudante: '0000002' }] as unknown as EstudanteDetalhado[];

describe('planilha de notas do professor', () => {
  it('lê o contexto e as notas preenchidas; ignora as linhas sem nota', async () => {
    const r = await analisarPlanilhaNotas(planilha(meta, [['Ana', '0000001', '14,5'], ['Bruno', '0000002', '']]), 'ACAD01', turmas, estudantes);
    expect(r.erros).toEqual([]);
    expect(r.contexto?.codigoTurma).toBe('T6A');
    expect(r.linhas).toHaveLength(1);
    expect(r.linhas[0]).toMatchObject({ codigoEstudante: '0000001', valorNota: 14.5 });
    expect(r.totalLinhasIgnoradas).toBe(1);
  });

  it('recusa modelo de outra instituição e turma que não é mais do professor', async () => {
    const outra = await analisarPlanilhaNotas(planilha(meta, [['Ana', '0000001', '10']]), 'OUTRA', turmas, estudantes);
    expect(outra.contexto).toBeNull();
    expect(outra.erros[0].mensagem).toMatch(/outra instituição/);
    const semTurma = await analisarPlanilhaNotas(planilha(meta, [['Ana', '0000001', '10']]), 'ACAD01', [], estudantes);
    expect(semTurma.erros[0].mensagem).toMatch(/não existe mais/);
  });

  it('aponta nota fora de 0 a 20 e estudante que saiu da turma', async () => {
    const r = await analisarPlanilhaNotas(planilha(meta, [['Ana', '0000001', '25'], ['Carlos', '0000009', '10']]), 'ACAD01', turmas, estudantes);
    expect(r.erros.map((e) => e.campo)).toEqual(['Valor da Nota', 'Código do Estudante']);
  });
});
