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
  it('começa na primeira etapa, sem "Passo anterior" e com Continuar', () => {
    render(<Exemplo />);
    expect(screen.getByText('conteúdo a')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Passo anterior/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
  });

  it('avança, volta e mostra a ação final só na última etapa', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('conteúdo b')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: /Passo anterior/ }));
    expect(screen.getByText('conteúdo a')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('conteúdo c')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
  });

  it('só as etapas já feitas são botões, e levam de volta a elas', async () => {
    const u = userEvent.setup();
    render(<Exemplo />);
    expect(screen.queryByRole('button', { name: /Voltar ao passo/ })).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    await u.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText('conteúdo c')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Voltar ao passo 3/ })).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Voltar ao passo 1: Primeira' }));
    expect(screen.getByText('conteúdo a')).toBeTruthy();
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
