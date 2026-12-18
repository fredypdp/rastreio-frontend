import { describe, it, expect } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { ehRecursoIndisponivel } from './recursos';

describe('ehRecursoIndisponivel', () => {
  it('só o 403 com código recurso_indisponivel conta', () => {
    expect(ehRecursoIndisponivel(new ApiError(403, 'Forbidden', { code: 'recurso_indisponivel' } as never))).toBe(true);
    expect(ehRecursoIndisponivel(new ApiError(403, 'Forbidden', { code: 'modulo_inativo' } as never))).toBe(false);
    expect(ehRecursoIndisponivel(new ApiError(500, 'Erro', { code: 'recurso_indisponivel' } as never))).toBe(false);
    expect(ehRecursoIndisponivel(new Error('x'))).toBe(false);
    expect(ehRecursoIndisponivel(null)).toBe(false);
  });
});
