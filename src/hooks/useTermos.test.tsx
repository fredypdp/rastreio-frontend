// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let usuario: unknown = null;
vi.mock('@/hooks/useRoutePermission', () => ({ useUserType: () => ({ user: usuario }) }));

import { useAplicarTermos, useTermos } from './useTermos';

describe('useTermos (Parte 12)', () => {
  beforeEach(() => { usuario = null; });

  it('academia de ensino superior lê "Cadeira"', () => {
    usuario = { academia: { nivel: 'superior' } };
    const { result } = renderHook(() => useTermos());
    expect(result.current.Disciplina).toBe('Cadeira');
    expect(result.current.disciplinas).toBe('cadeiras');
  });

  it('academia escolar e o estudante do nível escolar leem "Disciplina"', () => {
    usuario = { academia: { nivel: 'escola' } };
    expect(renderHook(() => useTermos()).result.current.Disciplina).toBe('Disciplina');
    usuario = { estudante: { academia_info: { nivel: 'escola' } } };
    expect(renderHook(() => useTermos()).result.current.Disciplinas).toBe('Disciplinas');
  });

  it('sem academia no contexto (administrador) lê "Disciplina/Cadeira"', () => {
    usuario = { tipo: 'admin' };
    expect(renderHook(() => useTermos()).result.current.Disciplina).toBe('Disciplina/Cadeira');
  });

  it('useAplicarTermos troca o texto pelo nível, sem tocar identificadores', () => {
    usuario = { academia: { nivel: 'superior' } };
    const aplicar = renderHook(() => useAplicarTermos()).result.current;
    expect(aplicar('Gerir matérias (materia_id)')).toBe('Gerir cadeiras (materia_id)');
  });
});
