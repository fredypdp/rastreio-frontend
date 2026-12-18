// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BotaoVoltar from './BotaoVoltar';

describe('BotaoVoltar', () => {
  it('com `destino` diz "Voltar para ..."; sem, só "Voltar"', () => {
    const { rerender } = render(<BotaoVoltar onClick={() => {}} destino="estudantes" />);
    expect(screen.getByRole('button').textContent).toContain('Voltar para estudantes');
    rerender(<BotaoVoltar onClick={() => {}} />);
    expect(screen.getByRole('button').textContent?.trim()).toBe('Voltar');
  });

  it('com `href` é um link', () => {
    render(<BotaoVoltar href="/estudantes" destino="estudantes" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/estudantes');
  });

  it('chama onClick e respeita `disabled`', async () => {
    const u = userEvent.setup();
    const aoClicar = vi.fn();
    const { rerender } = render(<BotaoVoltar onClick={aoClicar} />);
    await u.click(screen.getByRole('button'));
    expect(aoClicar).toHaveBeenCalledTimes(1);
    rerender(<BotaoVoltar onClick={aoClicar} disabled />);
    await u.click(screen.getByRole('button'));
    expect(aoClicar).toHaveBeenCalledTimes(1);
  });
});
