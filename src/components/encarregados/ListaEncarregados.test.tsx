// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

const listar = vi.hoisted(() => vi.fn());
const usuario = vi.hoisted(() => ({ tipo: 'academia' }));

vi.mock('@/lib/api/encarregados-service', () => ({ encarregadosService: { listar } }));
vi.mock('@/hooks/useRoutePermission', () => ({ useUserType: () => ({ user: usuario }) }));
vi.mock('@/components/common/PageBreadCrumb', () => ({ default: () => null }));
vi.mock('@/components/form/SearchableSelect', () => ({ default: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span> }));
vi.mock('@/lib/api', () => ({ consultasService: { listarAcademias: () => Promise.resolve({ academias: [] }) }, encarregadoService: {} }));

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

  it('o administrador usa a visão de todos', async () => {
    usuario.tipo = 'admin';
    listar.mockResolvedValue({ total: 0, page: 1, limit: 20, data: [] });
    render(<ListaEncarregados />);
    expect(await screen.findByText('Nenhum encarregado encontrado.')).toBeTruthy();
    expect(screen.getByText('Todas as instituições')).toBeTruthy();
    expect(listar).toHaveBeenCalledWith(true, expect.objectContaining({ vinculo: undefined }));
  });

  it('o botão de reenvio na lista só aparece para credenciais pendentes e quando o servidor permite', async () => {
    usuario.tipo = 'academia';
    const linha = (codigo: string, deve: boolean, pode: boolean) => ({ id: codigo, codigo, nome: codigo, vinculo: 'atual', deve_alterar_senha: deve, pode_reenviar_credenciais: pode });
    listar.mockResolvedValue({ total: 3, page: 1, limit: 20, data: [linha('EN1', true, true), linha('EN2', true, false), linha('EN3', false, true)] });
    render(<ListaEncarregados />);
    expect(await screen.findAllByRole('button', { name: 'Reenviar credenciais' })).toHaveLength(1);
  });
});
