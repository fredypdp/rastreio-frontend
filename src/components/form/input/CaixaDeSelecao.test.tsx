// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CaixaDeSelecao from './CaixaDeSelecao';

describe('CaixaDeSelecao', () => {
  it('clicar no rótulo inteiro alterna o valor', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<CaixaDeSelecao checked={false} onChange={aoMudar} rotulo="Consultar turmas" descricao="Ver turmas" />);
    await u.click(screen.getByText('Consultar turmas'));
    expect(aoMudar).toHaveBeenCalledWith(true);
  });

  it('marcada devolve false ao clicar; desativada não reage', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    const { rerender } = render(<CaixaDeSelecao checked onChange={aoMudar} rotulo="X" />);
    await u.click(screen.getByRole('checkbox'));
    expect(aoMudar).toHaveBeenCalledWith(false);
    aoMudar.mockClear();
    rerender(<CaixaDeSelecao checked onChange={aoMudar} rotulo="X" disabled />);
    await u.click(screen.getByText('X'));
    expect(aoMudar).not.toHaveBeenCalled();
  });
});
