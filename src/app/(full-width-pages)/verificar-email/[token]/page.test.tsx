// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const ctx = vi.hoisted(() => ({ params: {} as Record<string, string | undefined>, verificar: vi.fn() }));

vi.mock('next/navigation', () => ({ useParams: () => ctx.params, useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/lib/utils/email', () => ({ VerificarEmailComToken: ctx.verificar }));
vi.mock('next/link', () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

import VerificarEmailPage from './page';

describe('Verificar e-mail', () => {
  beforeEach(() => ctx.verificar.mockReset());

  it('sem token já nasce em erro e não chama o servidor', () => {
    ctx.params = {};
    render(<VerificarEmailPage />);
    expect(screen.getByText('Token Inválido')).toBeTruthy();
    expect(screen.queryByText('Verificando email...')).toBeNull();
    expect(ctx.verificar).not.toHaveBeenCalled();
  });

  it('com token verifica e mostra o sucesso', async () => {
    ctx.params = { token: 'abc' };
    ctx.verificar.mockResolvedValue({ message: 'Email verificado com sucesso!' });
    render(<VerificarEmailPage />);
    expect(screen.getByText('Verificando email...')).toBeTruthy();
    await waitFor(() => expect(ctx.verificar).toHaveBeenCalledWith('abc'));
    expect(await screen.findByText('Email verificado com sucesso!')).toBeTruthy();
  });
});
