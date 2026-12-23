import { describe, expect, it } from 'vitest';
import { montarPassosDoGuia } from './useAcademiaConfiguracaoStatus';
import type { ConfiguracaoStatusResponse } from '@/types/api';

const status = (limiteDefinido: boolean) => ({
  steps: {
    'limite-faltas': { completed: limiteDefinido, opcional: true },
    'ano-letivo': { completed: false },
    materias: { completed: false },
    turmas: { completed: false },
    estudantes: { completed: false, total: 0 },
    'estudantes-turmas': { completed: false },
  },
}) as ConfiguracaoStatusResponse;

describe('Guia de Configuração', () => {
  it('o limite de faltas é opcional: vem logo depois do ano letivo, sempre aberto e sem bloquear', () => {
    const passos = montarPassosDoGuia(status(false), 'escola', 'fundamental', true);
    const limite = passos[2];
    expect(passos[1].id).toBe('ano-letivo');
    expect(limite).toMatchObject({ id: 'limite-faltas', opcional: true, unlocked: true, current: false, completed: false, href: '/faltas/configuracoes' });
    expect(passos.find((p) => p.current)?.id).toBe('ano-letivo');
  });

  it('o superior já não tem passo de guia, categorias ou regras', () => {
    const ids = montarPassosDoGuia(status(true), 'superior', undefined, true).map((p) => p.id);
    expect(ids).toEqual(['email-verificacao', 'ano-letivo', 'limite-faltas', 'cursos', 'materias', 'turmas', 'estudantes', 'estudantes-turmas']);
  });
});
