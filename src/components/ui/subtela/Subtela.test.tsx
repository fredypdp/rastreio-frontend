// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Subtela from './index';

describe('Subtela', () => {
  it('fechada não renderiza nada', () => {
    render(<Subtela isOpen={false} onClose={() => {}}>conteúdo</Subtela>);
    expect(screen.queryByText('conteúdo')).toBeNull();
  });

  it('aberta mostra o título, o conteúdo e o Voltar padrão', () => {
    render(<Subtela isOpen onClose={() => {}} titulo="Novo professor" voltarPara="professores">conteúdo</Subtela>);
    expect(screen.getByText('conteúdo')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Novo professor' })).toBeTruthy();
    expect(screen.getByRole('button').textContent).toContain('Voltar para professores');
  });

  it('o botão Voltar e a tecla Esc fecham', async () => {
    const u = userEvent.setup();
    const aoFechar = vi.fn();
    render(<Subtela isOpen onClose={aoFechar}>conteúdo</Subtela>);
    await u.click(screen.getByRole('button'));
    expect(aoFechar).toHaveBeenCalledTimes(1);
    await u.keyboard('{Escape}');
    expect(aoFechar).toHaveBeenCalledTimes(2);
  });
});
