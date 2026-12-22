// src/app/(painel)/professor/lancar-faltas/SelecaoContextoFaltas.tsx
//
// Plano 2, Parte 2: o lançamento de faltas por planilha passou da academia para o professor. O professor só
// escolhe entre os SEUS vínculos (turma + matéria); o sumário da aula é opcional.
"use client";
import { useEffect, useMemo, useState } from 'react';
import { professorAreaService, tokenStorage } from '@/lib/api';
import { useUserCookie } from '@/hooks/useUserCookie';
import SearchableSelect from '@/components/form/SearchableSelect';
import Label from '@/components/form/Label';
import Button from '@/components/ui/button/Button';
import Icon from '@/components/ui/Icon';
import { periodosDaMateria, rotuloPeriodo } from '@/components/professor/LancamentoProfessor';
import type { EstudanteDaTurmaProfessor, MeuVinculoProfessor } from '@/types/contas';
import type { Sumario } from '@/types/api';
import { getAnoLabel, isAnoMedioValue } from '../../estudantes/cadastrar/massaHelpers';
import { gerarModeloExcelFaltas } from './faltasTemplate';
import type { ContextoModeloFaltas } from './faltasTypes';
import { useTermos } from "@/hooks/useTermos";

interface SelecaoContextoFaltasProps {
  onModeloGerado: (contexto: ContextoModeloFaltas) => void;
}

export default function SelecaoContextoFaltas({ onModeloGerado }: SelecaoContextoFaltasProps) {
  const termos = useTermos();
  const { user } = useUserCookie();
  const token = tokenStorage.get() || undefined;

  const [vinculos, setVinculos] = useState<MeuVinculoProfessor[]>([]);
  const [estudantes, setEstudantes] = useState<EstudanteDaTurmaProfessor[]>([]);
  const [sumarios, setSumarios] = useState<Sumario[]>([]);
  const [carregandoEstudantes, setCarregandoEstudantes] = useState(false);
  const [carregandoSumarios, setCarregandoSumarios] = useState(false);
  const [erro, setErro] = useState('');

  const [vinculoId, setVinculoId] = useState('');
  const [periodo, setPeriodo] = useState('');
  const [sumarioId, setSumarioId] = useState('');

  useEffect(() => {
    professorAreaService.meusVinculos(token).then((r) => setVinculos(r.data.filter((v) => v.status_turma === 'ativo'))).catch((e) => setErro(e?.message || 'Não foi possível carregar os seus vínculos.'));
  }, [token]);

  const vinculo = vinculos.find((v) => v.id === vinculoId);
  const periodos = useMemo(() => periodosDaMateria(vinculo), [vinculo]);
  const periodoEfetivo = periodo || (periodos.length === 1 ? periodos[0] : '');

  function carregarSumarios(escolhido: MeuVinculoProfessor, per: string) {
    setSumarioId('');
    setSumarios([]);
    if (!per) return;
    setCarregandoSumarios(true);
    professorAreaService
      .sumarios({ materia_id: escolhido.materia_id, periodo: per, ano_academico: escolhido.nivel }, token)
      .then((r) => setSumarios(r.sumarios ?? []))
      .catch(() => setSumarios([]))
      .finally(() => setCarregandoSumarios(false));
  }

  // Trocar de vínculo zera o resto e carrega os estudantes da turma (em evento, e não em efeito).
  function escolherVinculo(id: string) {
    setVinculoId(id);
    setPeriodo('');
    setEstudantes([]);
    const escolhido = vinculos.find((v) => v.id === id);
    if (!escolhido) {
      setSumarioId('');
      setSumarios([]);
      return;
    }
    setCarregandoEstudantes(true);
    professorAreaService
      .estudantesDaTurma(escolhido.codigo_turma, token)
      .then((r) => setEstudantes(r.data))
      .catch((e) => setErro(e?.message || 'Não foi possível carregar os estudantes da turma.'))
      .finally(() => setCarregandoEstudantes(false));
    const unicos = periodosDaMateria(escolhido);
    carregarSumarios(escolhido, unicos.length === 1 ? unicos[0] : '');
  }

  function escolherPeriodo(per: string) {
    setPeriodo(per);
    if (vinculo) carregarSumarios(vinculo, per);
  }

  const podeBaixar = !!vinculo && !!periodoEfetivo && estudantes.length > 0;

  const handleBaixar = () => {
    if (!podeBaixar || !vinculo) return;
    const ehSuperior = vinculo.materia_tipo === 'superior';
    const sumario = sumarios.find((s) => s.id === sumarioId);
    const contexto: ContextoModeloFaltas = {
      codigoAcademia: user?.codigo_academia ?? '',
      nomeAcademia: user?.nome_academia ?? '',
      nivel: ehSuperior ? 'superior' : isAnoMedioValue(vinculo.nivel) ? 'medio' : 'fundamental',
      anoAcademico: vinculo.nivel,
      anoAcademicoLabel: getAnoLabel(vinculo.nivel),
      codigoTurma: vinculo.codigo_turma,
      turmaLabel: `${vinculo.codigo_turma} · ${vinculo.turno}`,
      periodo: periodoEfetivo,
      periodoLabel: rotuloPeriodo(periodoEfetivo),
      materiaId: vinculo.materia_id,
      materiaNome: vinculo.materia_nome,
      versaoModelo: '1',
      sumarioId: sumarioId || undefined,
      sumarioTitulo: sumario?.sumario_titulo,
    };
    gerarModeloExcelFaltas(contexto, estudantes.map((e) => ({ nome: e.nome, codigo_estudante: e.codigo_estudante })));
    onModeloGerado(contexto);
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="flex items-start gap-3 mb-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
          <Icon icon="mdi:file-excel-outline" width={20} />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">1. Descarregar o modelo</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Escolha a turma e a {termos.disciplina} que você leciona e o período — o modelo já vem preparado com os estudantes dessa turma, ordenados pelo nome. O sumário da aula é opcional.
          </p>
        </div>
      </div>

      {erro && <p className="mb-4 text-sm text-error-600 dark:text-error-400">{erro}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Turma e {termos.disciplina} *</Label>
          <SearchableSelect
            value={vinculoId}
            options={vinculos.map((v) => ({ value: v.id, label: `Turma ${v.codigo_turma} · ${v.materia_nome} (${getAnoLabel(v.nivel)})` }))}
            onChange={(v) => escolherVinculo(v || '')}
            placeholder={vinculos.length ? `Selecione a turma e a ${termos.disciplina}` : 'Nenhum vínculo ativo encontrado'}
            isClearable={false}
            isDisabled={vinculos.length === 0}
          />
        </div>
        {vinculo && (
          <div>
            <Label>Período *</Label>
            <SearchableSelect
              value={periodoEfetivo}
              options={periodos.map((p) => ({ value: p, label: rotuloPeriodo(p) }))}
              onChange={(v) => escolherPeriodo(v || '')}
              placeholder="Selecione o período"
              isClearable={false}
              isDisabled={periodos.length <= 1}
            />
          </div>
        )}
        {vinculo && periodoEfetivo && (
          <div>
            <Label>Sumário da aula (opcional)</Label>
            <SearchableSelect
              value={sumarioId}
              options={sumarios.map((s) => ({ value: s.id, label: s.sumario_titulo }))}
              onChange={(v) => setSumarioId(v || '')}
              placeholder={carregandoSumarios ? 'A carregar sumários...' : sumarios.length ? 'Sem sumário' : 'Nenhum sumário cadastrado'}
              isClearable
              isDisabled={carregandoSumarios || sumarios.length === 0}
            />
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={handleBaixar} disabled={!podeBaixar || carregandoEstudantes}>
          {carregandoEstudantes ? 'A carregar estudantes...' : 'Descarregar modelo (.xlsx)'}
        </Button>
        {vinculo && !carregandoEstudantes && estudantes.length === 0 && <span className="text-sm text-gray-500">Esta turma não tem estudantes.</span>}
      </div>
    </div>
  );
}
