// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Assistente, { indiceDaEtapa } from './Assistente';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/x', useSearchParams: () => new URLSearchParams() }));

const ETAPAS = [{ id: 'a', titulo: 'Primeira' }, { id: 'b', titulo: 'Segunda' }, { id: 'c', titulo: 'Terceira' }];

function Exemplo({ pode = true }: { pode?: boolean }) {
  const [etapa, setEtapa] = useState(0);
  return (
    <Assistente etapas={ETAPAS} etapa={etapa} onMudarEtapa={setEtapa} podeAvancar={() => pode} acaoFinal={<button>Salvar</button>} cancelar={<button>Cancelar</button>}>
      <p>conteúdo {ETAPAS[etapa].id}</p>
    </Assistente>
  );
}

describe('Assistente', () => {
  it('começa na primeira etapa, sem Voltar e com Continuar', () => {
    render(<Exemplo />);
    expect(screen.getByText('conteúdo a')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Voltar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
  });

  it('avança, volta e mostra a ação final só na última etapa', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('conteúdo b')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.getByText('conteúdo a')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('conteúdo c')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
  });

  it('não avança quando a validação da etapa falha', async () => {
    const u = userEvent.setup();
    render(<Exemplo pode={false} />);
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('conteúdo a')).toBeTruthy();
  });

  it('marca a etapa atual para leitores de tela', () => {
    render(<Exemplo />);
    const atual = document.querySelector('[aria-current="step"]');
    expect(atual?.textContent).toContain('Primeira');
  });

  it('indiceDaEtapa: etapa desconhecida ou ausente cai na primeira', () => {
    expect(indiceDaEtapa('b', ['a', 'b'])).toBe(1);
    expect(indiceDaEtapa('zzz', ['a', 'b'])).toBe(0);
    expect(indiceDaEtapa(null, ['a', 'b'])).toBe(0);
  });
});
