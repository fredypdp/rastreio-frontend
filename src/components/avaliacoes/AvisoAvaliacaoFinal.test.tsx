// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import AvisoAvaliacaoFinal from './AvisoAvaliacaoFinal';

const { daAcademia, semMecanismo } = vi.hoisted(() => ({ daAcademia: vi.fn(), semMecanismo: vi.fn() }));
vi.mock('@/lib/api', () => ({ disponibilidadeAvaliacaoFinalService: { daAcademia, semMecanismo } }));
vi.mock('next/navigation', () => ({ usePathname: () => '/painel' }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('aviso de avaliação final indisponível', () => {
  it('a instituição superior vê só o texto genérico', async () => {
    daAcademia.mockResolvedValue({ disponivel: false, mensagem: 'Avaliação final indisponível no momento.' });
    render(<AvisoAvaliacaoFinal tipo="academia" nivel="superior" />);
    expect(await screen.findByText('Avaliação final indisponível no momento.')).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('o admin vê quantas são e a ligação para a lista', async () => {
    semMecanismo.mockResolvedValue({ total: 2, data: [] });
    render(<AvisoAvaliacaoFinal tipo="admin" />);
    expect(await screen.findByText(/2 instituição/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver a lista' })).toBeTruthy();
  });

  it('a escola não pergunta nada', () => {
    const { container } = render(<AvisoAvaliacaoFinal tipo="academia" nivel="escola" />);
    expect(container.textContent).toBe('');
    expect(daAcademia).not.toHaveBeenCalled();
    expect(semMecanismo).not.toHaveBeenCalled();
  });
});
