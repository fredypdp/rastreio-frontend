// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import SeloRecalculo from './SeloRecalculo';
import { descreverRecalculo } from '@/lib/recalculo';
import type { AvaliacaoFinal } from '@/types/api';

const base = { id: '1', aprovado: false, nota_final: 8, registered_at: '2026-12-01T10:00:00Z' } as AvaliacaoFinal;
const recalculada: AvaliacaoFinal = {
  ...base,
  aprovado: true,
  nota_final: 12,
  recalculada_em: '2026-12-10T10:00:00Z',
  aprovado_anterior: false,
  nota_final_anterior: 8,
  motivo_recalculo: 'Recálculo automático (nota_corrigida, falta_removida): antes: normal reprovado (8.00) → exame_recurso aprovado (11.00); agora: normal aprovado (12.00)',
  avaliacoes_anuladas: ['exame_recurso'],
};

describe('selo de recálculo', () => {
  it('avaliação nunca recalculada não mostra nada', () => {
    const { container } = render(<SeloRecalculo avaliacao={base} />);
    expect(container.textContent).toBe('');
  });

  it('mostra antes, agora, motivo em texto e o exame anulado', () => {
    render(<SeloRecalculo avaliacao={recalculada} />);
    expect(screen.getByText(/Antes: reprovado, nota 8\. Agora: aprovado, nota 12\./)).toBeTruthy();
    expect(screen.getByText('Motivo: uma nota foi corrigida e uma falta foi removida.')).toBeTruthy();
    expect(screen.getByText('O exame de recurso deixou de ser necessário.')).toBeTruthy();
    expect(descreverRecalculo(recalculada)?.mudouResultado).toBe(true);
  });

  it('só a nota mudou: o resultado não é marcado como mudado', () => {
    expect(descreverRecalculo({ ...recalculada, aprovado_anterior: true })?.mudouResultado).toBe(false);
  });
});
