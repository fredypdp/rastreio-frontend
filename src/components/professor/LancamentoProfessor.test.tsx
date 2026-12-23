// @vitest-environment jsdom
// Plano 2, Parte 2 — o professor lança, corrige e remove notas e faltas.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const servico = vi.hoisted(() => ({
  registrarNota: vi.fn(),
  registrarNotasEmLote: vi.fn(),
  registrarFalta: vi.fn(),
  registrarFaltasEmLote: vi.fn(),
  corrigirNota: vi.fn(),
  removerNota: vi.fn(),
  corrigirFalta: vi.fn(),
  removerFalta: vi.fn(),
}));
vi.mock('@/lib/api', () => ({ professorAreaService: servico }));

import {
  categoriasDoAno,
  CorrigirRegistroSubtela,
  LancarFaltasSubtela,
  LancarNotasSubtela,
  periodosDaMateria,
  rotuloPeriodo,
} from './LancamentoProfessor';
import type { MeuVinculoProfessor, MinhaTurmaProfessor, EstudanteDaTurmaProfessor, NotaConsultaProfessor, FaltaConsultaProfessor } from '@/types/contas';

const turma: MinhaTurmaProfessor = { codigo_turma: '6A', nivel: '6_ano_fundamental', turno: 'manha', status: 'ativo', total_estudantes: 2 } as MinhaTurmaProfessor;
const vinculo = (extra: Partial<MeuVinculoProfessor> = {}): MeuVinculoProfessor => ({
  id: 'v1', codigo_turma: '6A', materia_id: 'm1', materia_nome: 'Matemática', nivel: '6_ano_fundamental', turno: 'manha', status_turma: 'ativo', materia_periodo: '', materia_tipo: 'escolar', ...extra,
});
const estudantes: EstudanteDaTurmaProfessor[] = [
  { codigo_estudante: '0000001', nome: 'Ana' } as EstudanteDaTurmaProfessor,
  { codigo_estudante: '0000002', nome: 'Bruno' } as EstudanteDaTurmaProfessor,
];

beforeEach(() => {
  Object.values(servico).forEach((f) => f.mockReset());
});

describe('auxiliares', () => {
  it('períodos: trimestres na escola e o período fixo da matéria no superior', () => {
    expect(periodosDaMateria(vinculo())).toEqual(['1_trimestre', '2_trimestre', '3_trimestre']);
    expect(periodosDaMateria(vinculo({ materia_tipo: 'superior', materia_periodo: '1_semestre' }))).toEqual(['1_semestre']);
    expect(periodosDaMateria(undefined)).toEqual([]);
    expect(rotuloPeriodo('2_trimestre')).toBe('2º trimestre');
  });

  it('categorias: só as do ano acadêmico da turma (lista vazia vale para todos)', () => {
    const cats = [{ codigo: 'a', nome: 'A', anos_academicos: ['6_ano_fundamental'] }, { codigo: 'b', nome: 'B', anos_academicos: ['7_ano_fundamental'] }, { codigo: 'c', nome: 'C' }];
    expect(categoriasDoAno(cats, '6_ano_fundamental').map((c) => c.codigo)).toEqual(['a', 'c']);
  });
});

describe('lançar notas', () => {
  const cats = [{ codigo: 'nota_professor', nome: 'Nota do professor' }];

  it('uma nota só vai pela rota direta, com o tipo, o período e a categoria escolhidos', async () => {
    servico.registrarNota.mockResolvedValue({});
    const gravado = vi.fn();
    const u = userEvent.setup();
    render(<LancarNotasSubtela turma={turma} vinculos={[vinculo()]} estudantes={estudantes} categorias={cats} onClose={() => {}} onGravado={gravado} />);
    await u.type(screen.getAllByRole('spinbutton')[0], '14.5');
    await u.click(screen.getByRole('button', { name: /Lançar 1 nota/ }));
    await waitFor(() => expect(servico.registrarNota).toHaveBeenCalledTimes(1));
    expect(servico.registrarNota).toHaveBeenCalledWith({
      codigo_estudante: '0000001', periodo: '1_trimestre', materia_disciplinar_id: 'm1', tipo: 'escolar', categoria: 'nota_professor', nota: 14.5, observacao: undefined,
    });
    expect(gravado).toHaveBeenCalledWith('Nota lançada.');
    expect(servico.registrarNotasEmLote).not.toHaveBeenCalled();
  });

  it('sem nenhuma nota preenchida o envio fica desligado', () => {
    render(<LancarNotasSubtela turma={turma} vinculos={[vinculo()]} estudantes={estudantes} categorias={cats} onClose={() => {}} onGravado={() => {}} />);
    expect((screen.getByRole('button', { name: /Lançar/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('erro do servidor (por exemplo, sem vínculo) aparece e nada é dado como gravado', async () => {
    servico.registrarNota.mockRejectedValue(new Error('você não leciona esta matéria a este estudante'));
    const gravado = vi.fn();
    const u = userEvent.setup();
    render(<LancarNotasSubtela turma={turma} vinculos={[vinculo()]} estudantes={estudantes} categorias={cats} onClose={() => {}} onGravado={gravado} />);
    await u.type(screen.getAllByRole('spinbutton')[0], '10');
    await u.click(screen.getByRole('button', { name: /Lançar 1 nota/ }));
    await screen.findByText(/não leciona esta matéria/);
    expect(gravado).not.toHaveBeenCalled();
  });
});

describe('lançar faltas', () => {
  it('só quem tem quantidade maior que zero entra, e a data vai no formato da API', async () => {
    servico.registrarFalta.mockResolvedValue({});
    const gravado = vi.fn();
    const u = userEvent.setup();
    render(<LancarFaltasSubtela turma={turma} vinculos={[vinculo()]} estudantes={estudantes} onClose={() => {}} onGravado={gravado} />);
    await u.type(screen.getAllByRole('spinbutton')[1], '2');
    await u.click(screen.getByRole('button', { name: /Lançar 1 falta/ }));
    await waitFor(() => expect(servico.registrarFalta).toHaveBeenCalledTimes(1));
    const enviado = servico.registrarFalta.mock.calls[0][0];
    expect(enviado).toMatchObject({ codigo_estudante: '0000002', quantidade: 2, periodo: '1_trimestre', materia_disciplinar_id: 'm1' });
    expect(enviado.data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(gravado).toHaveBeenCalledWith('Falta lançada.');
  });
});

describe('corrigir e remover', () => {
  const nota = { id: 'n1', codigo_estudante: '0000001', materia_id: 'm1', ano_lectivo: '2025_2026', periodo: '1_trimestre', tipo: 'escolar', categoria: 'nota_professor', nota: 8, ano_academico: '6_ano_fundamental', registered_at: '' } as NotaConsultaProfessor;
  const falta = { id: 'f1', codigo_estudante: '0000001', materia_id: 'm1', ano_lectivo: '2025_2026', data: '2026-02-10', quantidade: 2, periodo: '1_trimestre', sumario_titulo: '' } as FaltaConsultaProfessor;

  it('corrigir exige o motivo e envia a nota nova', async () => {
    servico.corrigirNota.mockResolvedValue({});
    const gravado = vi.fn();
    const u = userEvent.setup();
    render(<CorrigirRegistroSubtela alvo={{ tipo: 'nota', registro: nota, estudante: 'Ana', materia: 'Matemática' }} onClose={() => {}} onGravado={gravado} />);
    const [campoNota] = screen.getAllByRole('spinbutton');
    await u.clear(campoNota);
    await u.type(campoNota, '12');
    await u.click(screen.getByRole('button', { name: 'Corrigir' }));
    await screen.findByText(/Informe o motivo da correção/);
    expect(servico.corrigirNota).not.toHaveBeenCalled();
    await u.type(screen.getByPlaceholderText(/Explique o motivo/), 'prova revista');
    await u.click(screen.getByRole('button', { name: 'Corrigir' }));
    await waitFor(() => expect(servico.corrigirNota).toHaveBeenCalledWith('n1', { nota: 12, observacao: undefined, motivo: 'prova revista' }));
    expect(gravado).toHaveBeenCalledWith('Nota corrigida.');
  });

  it('remover pede confirmação e o motivo, e só então chama o servidor', async () => {
    servico.removerFalta.mockResolvedValue({});
    const gravado = vi.fn();
    const u = userEvent.setup();
    render(<CorrigirRegistroSubtela alvo={{ tipo: 'falta', registro: falta, estudante: 'Ana', materia: 'Matemática' }} onClose={() => {}} onGravado={gravado} />);
    await u.click(screen.getByRole('button', { name: 'Remover' }));
    await u.click(screen.getByRole('button', { name: 'Sim, remover' }));
    await screen.findByText(/Informe o motivo da remoção/);
    expect(servico.removerFalta).not.toHaveBeenCalled();
    await u.type(screen.getByPlaceholderText(/Explique o motivo/), 'o aluno estava presente');
    await u.click(screen.getByRole('button', { name: 'Remover' }));
    await u.click(screen.getByRole('button', { name: 'Sim, remover' }));
    await waitFor(() => expect(servico.removerFalta).toHaveBeenCalledWith('f1', 'o aluno estava presente'));
    expect(gravado).toHaveBeenCalledWith('Falta removida.');
  });

  it('falta: quantidade menor que 1 é recusada (para tirar a falta existe Remover)', async () => {
    const u = userEvent.setup();
    render(<CorrigirRegistroSubtela alvo={{ tipo: 'falta', registro: falta, estudante: 'Ana', materia: 'Matemática' }} onClose={() => {}} onGravado={() => {}} />);
    const [campo] = screen.getAllByRole('spinbutton');
    await u.clear(campo);
    await u.type(campo, '0');
    await u.type(screen.getByPlaceholderText(/Explique o motivo/), 'x');
    await u.click(screen.getByRole('button', { name: 'Corrigir' }));
    await screen.findByText(/use Remover/);
    expect(servico.corrigirFalta).not.toHaveBeenCalled();
  });
});
