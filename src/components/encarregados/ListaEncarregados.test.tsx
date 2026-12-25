// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const listar = vi.hoisted(() => vi.fn());
const usuario = vi.hoisted(() => ({ tipo: 'academia' }));

vi.mock('@/lib/api/encarregados-service', () => ({ encarregadosService: { listar } }));
vi.mock('@/hooks/useRoutePermission', () => ({ useUserType: () => ({ user: usuario }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));

import ListaEncarregados from './ListaEncarregados';

describe('Encarregados: lista (Parte 15)', () => {
  beforeEach(() => listar.mockReset());
  afterEach(cleanup);

  it('a academia vê os atuais, com o documento; o anterior só com a identificação', async () => {
    usuario.tipo = 'academia';
    listar.mockResolvedValue({ total: 2, page: 1, limit: 20, data: [
      { codigo: 'EN1', nome: 'Ana', vinculo: 'atual', telefone: '923000001', status: 'ativo', total_educandos: 2, documento: { tipo: 'passaporte', numero: 'N1234567', completo: true } },
      { codigo: 'EN2', nome: 'Bia', vinculo: 'anterior' },
    ] });
    render(<ListaEncarregados />);
    expect(await screen.findByText('Passaporte N1234567')).toBeTruthy();
    expect(screen.getByText('Vínculo anterior')).toBeTruthy();
    expect(listar).toHaveBeenCalledWith(false, expect.objectContaining({ vinculo: 'atuais' }));
  });

  it('o administrador usa a visão de todos e vê os conflitos sem encarregado', async () => {
    usuario.tipo = 'admin';
    listar.mockResolvedValue({ total: 0, page: 1, limit: 20, data: [], sem_encarregado: [{ codigo_estudante: 'AL1', codigo_academia: 'AC1', numero: '001', motivo: 'sem_encarregado' }] });
    render(<ListaEncarregados />);
    expect(await screen.findByText(/AL1/)).toBeTruthy();
    expect(listar).toHaveBeenCalledWith(true, expect.objectContaining({ vinculo: undefined }));
  });
});
