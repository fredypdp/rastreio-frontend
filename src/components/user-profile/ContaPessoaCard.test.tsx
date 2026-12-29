// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ContaPessoaCard from './ContaPessoaCard';
import type { MeuPerfilResponse } from '@/types/api';

vi.mock('./ContatoComConfirmacao', () => ({ default: () => null }));
vi.mock('./VerificacaoTelefoneCard', () => ({ default: () => null }));
vi.mock('./VerificacaoEmailCard', () => ({ default: () => null }));

const perfil = {
  tipo: 'academia',
  tipo_real: 'secretario',
  nome: 'Ana',
  status: 'ativo',
  permissoes: ['estudantes.ver', 'financeiro.gerir', 'chave.sem_nome'],
  permissoes_detalhes: [
    { chave: 'estudantes.ver', nome: 'Ver estudantes', descricao: 'Consultar a lista', grupo: 'Estudantes' },
    { chave: 'financeiro.gerir', nome: 'Gerir finanças', descricao: 'Criar cobranças', grupo: 'Finanças' },
  ],
} as unknown as MeuPerfilResponse;

describe('perfil do secretário', () => {
  it('mostra os nomes por grupo e nunca as chaves nem os valores internos', () => {
    const { container } = render(<ContaPessoaCard profile={perfil} />);
    for (const texto of ['Ver estudantes', 'Gerir finanças', 'Estudantes', 'Finanças', 'Secretário', 'Conta ativa']) {
      expect(screen.getByText(texto)).toBeTruthy();
    }
    for (const bruto of ['estudantes.ver', 'financeiro.gerir', 'chave.sem_nome']) {
      expect(container.innerHTML).not.toContain(bruto);
    }
    expect(screen.queryByText('ativo')).toBeNull();
    expect(screen.queryByText('secretario')).toBeNull();
  });

  it('sem nomes não mostra o quadro (a chave não é texto reserva)', () => {
    const { container } = render(<ContaPessoaCard profile={{ ...perfil, permissoes_detalhes: undefined }} />);
    expect(screen.queryByText('Minhas permissões')).toBeNull();
    expect(container.innerHTML).not.toContain('estudantes.ver');
  });
});
