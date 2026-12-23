// @vitest-environment jsdom
// Plano 2, Parte 33 — a faixa da conta desvinculada não manda usar uma ação bloqueada.
import { it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AvisoContaDesvinculada from './AvisoContaDesvinculada';

it('diz que o pedido de revinculação está temporariamente indisponível', () => {
  render(<AvisoContaDesvinculada />);
  expect(screen.getByRole('status').textContent).toContain('revinculação acadêmica está temporariamente indisponível');
});
