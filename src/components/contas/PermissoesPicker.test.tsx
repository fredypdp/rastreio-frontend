// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PermissoesPicker, { expandirImplicadas } from './PermissoesPicker';
import type { PermissaoCatalogo } from '@/types/contas';

const CATALOGO: PermissaoCatalogo[] = [
  { chave: 'turmas.ver', rotulo: 'Consultar turmas', descricao: 'Ver turmas', grupo: 'Turmas' },
  { chave: 'turmas.gerir', rotulo: 'Gerir turmas', descricao: 'Criar turmas', grupo: 'Turmas', implica: ['turmas.ver'] },
  { chave: 'cursos.gerir', rotulo: 'Gerir cursos', descricao: 'Criar cursos', grupo: 'Cursos' },
];

function Exemplo({ inicial = [] as string[], aoMudar = (_: string[]) => {} }) {
  const [v, setV] = useState(inicial);
  return <PermissoesPicker catalogo={CATALOGO} valor={v} onChange={(x) => { setV(x); aoMudar(x); }} />;
}

describe('expandirImplicadas', () => {
  it('gerir traz ver; chave fora do catálogo é descartada; resultado ordenado', () => {
    expect(expandirImplicadas(CATALOGO, ['turmas.gerir', 'notas.lancar'])).toEqual(['turmas.gerir', 'turmas.ver']);
  });
});

describe('PermissoesPicker', () => {
  it('marcar "gerir" marca "ver" e trava o "ver"', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<Exemplo aoMudar={aoMudar} />);
    await u.click(screen.getByText('Gerir turmas'));
    expect(aoMudar).toHaveBeenLastCalledWith(['turmas.gerir', 'turmas.ver']);
    const ver = screen.getByText('Consultar turmas').closest('label')!.querySelector('input')!;
    expect(ver.checked).toBe(true);
    expect(ver.disabled).toBe(true);
  });

  it('"Todas as permissões" marca todas e o contador acompanha', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    expect(screen.getByText('0 de 3 permissões')).toBeTruthy();
    await u.click(screen.getByText('Todas as permissões'));
    expect(screen.getByText('3 de 3 permissões')).toBeTruthy();
  });

  it('"Marcar o grupo" marca o grupo todo', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<Exemplo aoMudar={aoMudar} />);
    await u.click(screen.getAllByText('Marcar o grupo')[0]);
    expect(aoMudar).toHaveBeenLastCalledWith(['turmas.gerir', 'turmas.ver']);
  });
});
