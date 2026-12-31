// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DatePicker, { paraData, paraIso } from './DatePicker';

afterEach(cleanup);

const campo = () => document.querySelector<HTMLInputElement>('.campo-de-data input')!;

describe('DatePicker (Parte 42)', () => {
  it('converte sem passar por UTC e recusa datas que não existem', () => {
    expect(paraIso(paraData('2026-03-01'))).toBe('2026-03-01');
    expect(paraData('2026-03-01')!.getDate()).toBe(1);
    expect(paraData('2026-02-30')).toBeNull();
    expect(paraData('')).toBeNull();
    expect(paraIso(null)).toBe('');
  });

  it('mostra DD/MM/AAAA e o rótulo', () => {
    render(<DatePicker label="Data de nascimento" value="1990-12-05" onChange={() => {}} />);
    expect(campo().value).toBe('05/12/1990');
    expect(document.querySelector('label')!.textContent).toBe('Data de nascimento');
  });

  it('a data escrita pelo teclado sai em AAAA-MM-DD', async () => {
    const mudou = vi.fn();
    function Controlado() {
      const [valor, setValor] = useState('');
      return <DatePicker ariaLabel="Data" value={valor} onChange={(v) => { setValor(v); mudou(v); }} />;
    }
    render(<Controlado />);
    await userEvent.click(campo());
    campo().setSelectionRange(0, 0);
    await userEvent.keyboard('07');
    await userEvent.keyboard('03');
    await userEvent.keyboard('2001');
    expect(campo().value).toBe('07/03/2001');
    expect(mudou).toHaveBeenLastCalledWith('2001-03-07');
  });
});
