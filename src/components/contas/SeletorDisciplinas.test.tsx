// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SeletorDisciplinas, { chaveDaDisciplina } from './SeletorDisciplinas';
import type { Materia } from '@/types/api';

const materia = (o: Partial<Materia> & { id: string; nome: string }) => ({ status: 'ativo', type: 'superior', anos_academicos: ['1_ano_superior'], ...o }) as unknown as Materia;

describe('SeletorDisciplinas', () => {
  it('sem disciplinas ativas orienta a criá-las antes', () => {
    render(<SeletorDisciplinas materias={[materia({ id: 'm1', nome: 'Cálculo', status: 'inativo' })]} valor={[]} onChange={() => {}} />);
    expect(screen.getByText(/Ainda não há disciplinas\/cadeiras ativas/)).toBeTruthy();
  });

  it('marca uma disciplina (matéria + ano) e avisa quantas foram escolhidas', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<SeletorDisciplinas materias={[materia({ id: 'm1', nome: 'Cálculo' })]} valor={[]} onChange={aoMudar} />);
    expect(screen.getByText('Nenhuma disciplina escolhida')).toBeTruthy();
    await u.click(screen.getByRole('checkbox'));
    expect(aoMudar).toHaveBeenCalledWith([{ materia_id: 'm1', ano_academico: '1_ano_superior' }]);
  });

  it('o que o professor já tem aparece marcado e bloqueado', () => {
    render(<SeletorDisciplinas materias={[materia({ id: 'm1', nome: 'Cálculo' })]} valor={[]} jaTem={[{ materia_id: 'm1', ano_academico: '1_ano_superior' }]} onChange={() => {}} />);
    const caixa = screen.getByRole('checkbox') as HTMLInputElement;
    expect(caixa.checked).toBe(true);
    expect(caixa.disabled).toBe(true);
    expect(screen.getByText('Já tem')).toBeTruthy();
  });

  it('a busca filtra as disciplinas', async () => {
    const u = userEvent.setup();
    render(<SeletorDisciplinas materias={[materia({ id: 'm1', nome: 'Cálculo' }), materia({ id: 'm2', nome: 'Física' })]} valor={[]} onChange={() => {}} />);
    await u.type(screen.getByLabelText('Buscar disciplina/cadeira'), 'fís');
    expect(screen.queryByText('Cálculo')).toBeNull();
    expect(screen.getByText('Física')).toBeTruthy();
  });

  it('chaveDaDisciplina junta matéria e ano', () => {
    expect(chaveDaDisciplina({ materia_id: 'm1', ano_academico: 'x' })).toBe('m1|x');
  });
});
