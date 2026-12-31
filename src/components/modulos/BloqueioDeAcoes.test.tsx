// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import BloqueioDeAcoes from './BloqueioDeAcoes';
import AvisoModuloInativo from './AvisoModuloInativo';

let caminho = '/estudantes';
let modulos: Record<string, unknown> = {};
vi.mock('next/navigation', () => ({ usePathname: () => caminho }));
vi.mock('next/link', () => ({ default: ({ href, children, ...r }: { href: string; children: React.ReactNode }) => <a href={href} {...r}>{children}</a> }));
vi.mock('@/context/ModulosContext', () => ({ useModulos: () => modulos }));

const contexto = (situacao: 'ativo' | 'consulta' | 'oculto', podeContratar = true) => ({
  aplicavel: true,
  carregando: false,
  podeContratar,
  inativo: () => situacao !== 'ativo',
  estado: () => ({ ativo: situacao === 'ativo', recursos_excluidos: [] }),
  situacaoDoModulo: () => situacao,
});

beforeEach(() => { caminho = '/estudantes'; });

describe('módulo oculto (nunca usado)', () => {
  it('substitui a página pelo bloqueio genérico, com botão para a assinatura', () => {
    modulos = contexto('oculto');
    render(<BloqueioDeAcoes><p>lista de estudantes</p></BloqueioDeAcoes>);
    expect(screen.queryByText('lista de estudantes')).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('Serviço indisponível');
    expect(screen.getByRole('link').getAttribute('href')).toBe('/assinatura');
  });

  it('quem não contrata (secretário, estudante...) vê o bloqueio sem botão', () => {
    modulos = contexto('oculto', false);
    render(<BloqueioDeAcoes><p>x</p></BloqueioDeAcoes>);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('o aviso do topo não aparece (a página inteira já está bloqueada)', () => {
    modulos = contexto('oculto');
    const { container } = render(<AvisoModuloInativo />);
    expect(container.innerHTML).toBe('');
  });
});

describe('módulo em consulta (já contratado, inativo)', () => {
  it('mostra a página e marca as ações como bloqueadas; o aviso aparece', () => {
    modulos = contexto('consulta');
    const { container } = render(<BloqueioDeAcoes><p>lista de estudantes</p></BloqueioDeAcoes>);
    expect(screen.getByText('lista de estudantes')).toBeTruthy();
    expect(container.querySelector('[data-modulo-inativo="true"]')).toBeTruthy();
    render(<AvisoModuloInativo />);
    expect(screen.getByRole('alert').textContent).toContain('não está ativo');
  });
});

describe('módulo ativo, página sem módulo ou contexto sem resposta', () => {
  it('ativo: nada bloqueado', () => {
    modulos = contexto('ativo');
    const { container } = render(<BloqueioDeAcoes><p>ok</p></BloqueioDeAcoes>);
    expect(container.querySelector('[data-modulo-inativo]')).toBeNull();
  });

  it('página fora de módulo (painel) nunca é bloqueada, mesmo com tudo oculto', () => {
    caminho = '/painel';
    modulos = contexto('oculto');
    render(<BloqueioDeAcoes><p>painel</p></BloqueioDeAcoes>);
    expect(screen.getByText('painel')).toBeTruthy();
  });

  it('enquanto não há resposta, mostra o esqueleto: nem a página do módulo, nem o bloqueio', () => {
    modulos = { ...contexto('oculto'), carregando: true };
    render(<BloqueioDeAcoes><p>lista de estudantes</p></BloqueioDeAcoes>);
    expect(screen.queryByText('lista de estudantes')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('em erro (sem situação), não bloqueia: quem nega é o servidor', () => {
    modulos = { ...contexto('oculto'), situacaoDoModulo: () => undefined, inativo: () => false };
    render(<BloqueioDeAcoes><p>lista de estudantes</p></BloqueioDeAcoes>);
    expect(screen.getByText('lista de estudantes')).toBeTruthy();
  });
});
