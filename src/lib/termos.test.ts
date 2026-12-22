import { describe, expect, it } from 'vitest';
import { aplicarSistemaDeGestao, aplicarTermos, nivelDoPerfil, termosDisciplina } from './termos';

describe('glossário (Parte 12)', () => {
  it('escola e superior têm termos próprios; sem academia é Disciplina/Cadeira', () => {
    expect(termosDisciplina('escola').Disciplinas).toBe('Disciplinas');
    expect(termosDisciplina('superior').disciplina).toBe('cadeira');
    expect(termosDisciplina(undefined).Disciplina).toBe('Disciplina/Cadeira');
    expect(termosDisciplina(null).disciplinas).toBe('disciplinas/cadeiras');
  });

  it('aplicarTermos respeita nível, caixa e plural', () => {
    expect(aplicarTermos('Matérias do curso', 'superior')).toBe('Cadeiras do curso');
    expect(aplicarTermos('a matéria disciplinar já existe', 'escola')).toBe('a disciplina já existe');
    expect(aplicarTermos('Buscar matéria', undefined)).toBe('Buscar disciplina/cadeira');
  });

  it('não toca identificadores, rotas nem "material"', () => {
    for (const t of ['materia_id', '/academia/materia', 'material de apoio', 'MateriaDisciplinar', 'materias_aplicaveis']) {
      expect(aplicarTermos(t, 'superior')).toBe(t);
    }
  });

  it('nível vem do perfil: academia, secretário/professor ou estudante', () => {
    expect(nivelDoPerfil({ academia: { nivel: 'superior' } })).toBe('superior');
    expect(nivelDoPerfil({ estudante: { academia_info: { nivel: 'escola' } } })).toBe('escola');
    expect(nivelDoPerfil(null)).toBeUndefined();
  });

  it('"plataforma de gestão" vira "sistema de gestão"', () => {
    expect(aplicarSistemaDeGestao('Plataforma de gestão acadêmica')).toBe('Sistema de gestão acadêmica');
    expect(aplicarSistemaDeGestao('a plataforma de gestão')).toBe('a sistema de gestão');
  });
});
