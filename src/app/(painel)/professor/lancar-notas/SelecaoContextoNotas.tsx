// src/app/(painel)/professor/lancar-notas/SelecaoContextoNotas.tsx
//
// Plano 2, Parte 2: o lançamento de notas por planilha passou da academia para o professor. O professor só
// escolhe entre os SEUS vínculos (turma + matéria); o modelo vem com os estudantes dessa turma.
"use client";
import { useEffect, useMemo, useState } from 'react';
import { professorAreaService, tokenStorage } from '@/lib/api';
import { useUserCookie } from '@/hooks/useUserCookie';
import SearchableSelect from '@/components/form/SearchableSelect';
import Label from '@/components/form/Label';
import Button from '@/components/ui/button/Button';
import Icon from '@/components/ui/Icon';
import { categoriasDoAno, periodosDaMateria, rotuloPeriodo } from '@/components/professor/LancamentoProfessor';
import type { CategoriaNotaProfessor, EstudanteDaTurmaProfessor, MeuVinculoProfessor } from '@/types/contas';
import { getAnoLabel, isAnoMedioValue } from '../../estudantes/cadastrar/massaHelpers';
import { gerarModeloExcelNotas } from './notasTemplate';
import type { ContextoModeloNotas } from './notasTypes';
import { useTermos } from "@/hooks/useTermos";

interface SelecaoContextoNotasProps {
  onModeloGerado: (contexto: ContextoModeloNotas) => void;
}

export default function SelecaoContextoNotas({ onModeloGerado }: SelecaoContextoNotasProps) {
  const termos = useTermos();
  const { user } = useUserCookie();
  const token = tokenStorage.get() || undefined;

  const [vinculos, setVinculos] = useState<MeuVinculoProfessor[]>([]);
  const [categorias, setCategorias] = useState<CategoriaNotaProfessor[]>([]);
  const [estudantes, setEstudantes] = useState<EstudanteDaTurmaProfessor[]>([]);
  const [carregandoEstudantes, setCarregandoEstudantes] = useState(false);
  const [erro, setErro] = useState('');

  const [vinculoId, setVinculoId] = useState('');
  const [periodo, setPeriodo] = useState('');
  const [categoria, setCategoria] = useState('');

  useEffect(() => {
    professorAreaService.meusVinculos(token).then((r) => setVinculos(r.data.filter((v) => v.status_turma === 'ativo'))).catch((e) => setErro(e?.message || 'Não foi possível carregar os seus vínculos.'));
    professorAreaService.categoriasNota(token).then((r) => setCategorias(r.categorias)).catch(() => setCategorias([]));
  }, [token]);

  const vinculo = vinculos.find((v) => v.id === vinculoId);
  const periodos = useMemo(() => periodosDaMateria(vinculo), [vinculo]);
  const categoriasDisponiveis = useMemo(() => (vinculo ? categoriasDoAno(categorias, vinculo.nivel) : []), [categorias, vinculo]);

  // Trocar de vínculo zera o resto e carrega os estudantes da turma (em evento, e não em efeito).
  function escolherVinculo(id: string) {
    setVinculoId(id);
    setPeriodo('');
    setCategoria('');
    setEstudantes([]);
    const escolhido = vinculos.find((v) => v.id === id);
    if (!escolhido) return;
    setCarregandoEstudantes(true);
    professorAreaService
      .estudantesDaTurma(escolhido.codigo_turma, token)
      .then((r) => setEstudantes(r.data))
      .catch((e) => setErro(e?.message || 'Não foi possível carregar os estudantes da turma.'))
      .finally(() => setCarregandoEstudantes(false));
  }

  const periodoEfetivo = periodo || (periodos.length === 1 ? periodos[0] : '');
  const podeBaixar = !!vinculo && !!periodoEfetivo && !!categoria && estudantes.length > 0;

  const handleBaixar = () => {
    if (!podeBaixar || !vinculo) return;
    const ehSuperior = vinculo.materia_tipo === 'superior';
    const contexto: ContextoModeloNotas = {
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
      categoria,
      categoriaNome: categoriasDisponiveis.find((c) => c.codigo === categoria)?.nome || categoria,
      tipoNota: ehSuperior ? 'superior' : 'escolar',
      versaoModelo: '1',
    };
    gerarModeloExcelNotas(contexto, estudantes.map((e) => ({ nome: e.nome, codigo_estudante: e.codigo_estudante })));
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
            Escolha a turma e a {termos.disciplina} que você leciona, o período e a categoria da nota — o modelo já vem preparado com os estudantes dessa turma, ordenados pelo nome.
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
              onChange={(v) => setPeriodo(v || '')}
              placeholder="Selecione o período"
              isClearable={false}
              isDisabled={periodos.length <= 1}
            />
          </div>
        )}
        {vinculo && (
          <div>
            <Label>Categoria da nota *</Label>
            <SearchableSelect
              value={categoria}
              options={categoriasDisponiveis.map((c) => ({ value: c.codigo, label: c.nome || c.codigo }))}
              onChange={(v) => setCategoria(v || '')}
              placeholder={categoriasDisponiveis.length ? 'Selecione a categoria' : 'Nenhuma categoria para este ano'}
              isClearable={false}
              isDisabled={categoriasDisponiveis.length === 0}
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
