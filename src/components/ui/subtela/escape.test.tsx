// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SearchableSelect from '@/components/form/SearchableSelect';
import { Subtela } from '.';

describe('Escape num campo aberto', () => {
  it('fecha primeiro o menu do seletor; só o seguinte fecha a subtela', async () => {
    const fechar = vi.fn();
    render(
      <Subtela isOpen onClose={fechar} titulo="Novo" voltarPara="lista">
        <SearchableSelect ariaLabel="Género" value="" onChange={() => {}} options={[{ value: 'f', label: 'Feminino' }]} />
      </Subtela>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Género' }));
    expect(screen.getByRole('option', { name: 'Feminino' })).toBeTruthy();

    await userEvent.keyboard('{Escape}');
    expect(fechar).not.toHaveBeenCalled();
    expect(screen.queryByRole('option')).toBeNull();

    await userEvent.keyboard('{Escape}');
    expect(fechar).toHaveBeenCalledTimes(1);
  });
});
