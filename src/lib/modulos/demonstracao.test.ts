import { describe, it, expect } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { ehDemonstracaoIndisponivelComPlanoPago, mostrarAvisoDemonstracaoJaUsada } from './demonstracao';

describe('ehDemonstracaoIndisponivelComPlanoPago', () => {
  it('só o 409 com o código da Parte 30 conta', () => {
    expect(ehDemonstracaoIndisponivelComPlanoPago(new ApiError(409, 'Conflict', { code: 'demonstracao_indisponivel_com_plano_pago' } as never))).toBe(true);
    expect(ehDemonstracaoIndisponivelComPlanoPago(new ApiError(409, 'Conflict', { code: 'demonstracao_ja_usada' } as never))).toBe(false);
    expect(ehDemonstracaoIndisponivelComPlanoPago(new ApiError(403, 'Forbidden', { code: 'demonstracao_indisponivel_com_plano_pago' } as never))).toBe(false);
    expect(ehDemonstracaoIndisponivelComPlanoPago(new Error('x'))).toBe(false);
    expect(ehDemonstracaoIndisponivelComPlanoPago(undefined)).toBe(false);
  });
});

describe('mostrarAvisoDemonstracaoJaUsada', () => {
  const base = { disponivel: false, usada: false, em_curso: false };

  it('quem apenas paga (nunca usou) NÃO vê "já foi usada"', () => {
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, plano_pago_em_curso: true, motivo_indisponivel: 'plano_pago_em_curso' })).toBe(false);
  });

  it('quem usou a demonstração vê o aviso, mesmo pagando agora', () => {
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, usada: true, plano_pago_em_curso: true, motivo_indisponivel: 'ja_usada' })).toBe(true);
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, usada: true, motivo_indisponivel: 'ja_usada' })).toBe(true);
  });

  it('com a demonstração disponível ou em curso não há aviso', () => {
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, disponivel: true, motivo_indisponivel: '' })).toBe(false);
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, usada: true, em_curso: true, motivo_indisponivel: 'ja_usada' })).toBe(false);
  });

  it('servidor anterior à 7.6.0 (sem motivo_indisponivel): vale a regra antiga', () => {
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, usada: true })).toBe(true);
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, usada: false })).toBe(false);
    expect(mostrarAvisoDemonstracaoJaUsada({ ...base, usada: true, em_curso: true })).toBe(false);
  });
});
