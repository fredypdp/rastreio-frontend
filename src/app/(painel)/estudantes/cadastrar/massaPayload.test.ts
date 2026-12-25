import { describe, expect, it } from 'vitest';
import { construirPayloadEstudante } from './massaPayload';
import type { ContextoModelo, EstudanteBulkRow } from './massaTypes';

const contexto = { nivel: 'fundamental', anoAcademico: '2_ano_fundamental', modoCadastro: 'geral' } as ContextoModelo;
const linha = (extra: Partial<EstudanteBulkRow>) => ({
  nome: 'Aluno', genero: 'masculino', dataNascimentoIso: '2014-01-01', email: '', telefone: '', telefoneEncarregado: '923000000',
  bilheteIdentidade: '', bilheteIdentidadeEncarregado: '', passaporte: '', passaporteEncarregado: '', encarregadoNome: 'Mãe',
  encarregadoGenero: 'feminino', encarregadoEmail: '', encarregadoRelacao: '', encarregadoRelacaoOutro: '', ...extra,
}) as EstudanteBulkRow;

describe('cadastro em massa: documento (Parte 9)', () => {
  it('o documento do encarregado vai no bloco dele, nunca no estudante', () => {
    const p = construirPayloadEstudante(linha({ bilheteIdentidadeEncarregado: '123456789la041', passaporte: 'n 123-4567' }), contexto);
    expect(p.encarregado?.bilhete_identidade).toBe('123456789LA041');
    expect(p.passaporte).toBe('N1234567');
    expect(p.bilhete_identidade).toBeUndefined();
    expect(p).not.toHaveProperty('bilhete_identidade_encarregado');
  });

  it('aceita passaporte do encarregado', () => {
    const p = construirPayloadEstudante(linha({ passaporteEncarregado: 'cs265436' }), contexto);
    expect(p.encarregado?.passaporte).toBe('CS265436');
  });
});
