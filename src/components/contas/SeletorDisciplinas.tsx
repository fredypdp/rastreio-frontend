// src/components/contas/SeletorDisciplinas.tsx
//
// Tarefa 53 — escolha das DISCIPLINAS de um professor: matéria + ano acadêmico (o curso vem da
// matéria). Uma caixa de seleção por ano da matéria, agrupadas por nível, com busca. Usado no
// cadastro do professor (obrigatório, ao menos uma) e em "Disciplinas" do professor.
"use client";

import { useMemo, useState } from "react";
import CaixaDeSelecao from "@/components/form/input/CaixaDeSelecao";
import { nivelDoAno, rotuloDoAno } from "@/lib/anos-academicos";
import type { Materia } from "@/types/api";
import type { NovaDisciplinaProfessor } from "@/types/contas";
import { useTermos } from "@/hooks/useTermos";

const NOME_DO_NIVEL: Record<string, string> = { fundamental: "Ensino fundamental", medio: "Ensino médio", superior: "Ensino superior" };
const ORDEM_DO_NIVEL = ["fundamental", "medio", "superior"];

export const chaveDaDisciplina = (d: NovaDisciplinaProfessor) => `${d.materia_id}|${d.ano_academico}`;

interface Props {
  materias: Materia[];
  /** Escolhidas agora. */
  valor: NovaDisciplinaProfessor[];
  onChange: (v: NovaDisciplinaProfessor[]) => void;
  /** Disciplinas que o professor já tem: aparecem marcadas e bloqueadas. */
  jaTem?: NovaDisciplinaProfessor[];
  nomeDoCurso?: (cursoId: string) => string | undefined;
}

export default function SeletorDisciplinas({ materias, valor, onChange, jaTem = [], nomeDoCurso }: Props) {
  const termos = useTermos();
  const [busca, setBusca] = useState("");
  const escolhidas = useMemo(() => new Set(valor.map(chaveDaDisciplina)), [valor]);
  const existentes = useMemo(() => new Set(jaTem.map(chaveDaDisciplina)), [jaTem]);

  const grupos = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const ativas = materias.filter((m) => m.status === "ativo" && (m.anos_academicos?.length ?? 0) > 0 && (!q || m.nome.toLowerCase().includes(q)));
    const porNivel = new Map<string, Materia[]>();
    for (const m of ativas) {
      const nivel = nivelDoAno(m.anos_academicos![0]) || m.type;
      porNivel.set(nivel, [...(porNivel.get(nivel) ?? []), m]);
    }
    return ORDEM_DO_NIVEL.filter((n) => porNivel.has(n)).map((n) => ({ nivel: n, materias: porNivel.get(n)!.sort((a, b) => a.nome.localeCompare(b.nome)) }));
  }, [materias, busca]);

  const alternar = (d: NovaDisciplinaProfessor, marcado: boolean) => {
    const chave = chaveDaDisciplina(d);
    onChange(marcado ? [...valor.filter((x) => chaveDaDisciplina(x) !== chave), d] : valor.filter((x) => chaveDaDisciplina(x) !== chave));
  };

  const total = valor.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder={`Buscar ${termos.disciplina}`}
          aria-label={`Buscar ${termos.disciplina}`}
          className="h-10 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:text-white/90 sm:max-w-xs"
        />
        <span className="text-sm text-gray-600 dark:text-gray-300" aria-live="polite">
          {total === 0 ? "Nenhuma disciplina escolhida" : `${total} disciplina(s) escolhida(s)`}
        </span>
      </div>

      {materias.filter((m) => m.status === "ativo").length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700">
          Ainda não há {termos.disciplinas} ativas. Crie as {termos.disciplinas} em Cursos e {termos.Disciplinas} antes de cadastrar professores.
        </p>
      ) : grupos.length === 0 ? (
        <p className="text-sm text-gray-500">Nenhuma {termos.disciplina} encontrada.</p>
      ) : (
        grupos.map((g) => (
          <fieldset key={g.nivel} className="space-y-2">
            <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{NOME_DO_NIVEL[g.nivel] ?? g.nivel}</legend>
            <div className="grid gap-3 md:grid-cols-2">
              {g.materias.map((m) => (
                <div key={m.id} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white/90">{m.nome}</p>
                  <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">
                    {[m.curso_id ? nomeDoCurso?.(m.curso_id) : undefined, m.periodo].filter(Boolean).join(" · ") || "\u00A0"}
                  </p>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {m.anos_academicos!.map((ano) => {
                      const d = { materia_id: m.id, ano_academico: ano };
                      const ja = existentes.has(chaveDaDisciplina(d));
                      return (
                        <CaixaDeSelecao
                          key={ano}
                          compacta
                          checked={ja || escolhidas.has(chaveDaDisciplina(d))}
                          disabled={ja}
                          onChange={(marcado) => alternar(d, marcado)}
                          rotulo={rotuloDoAno(ano)}
                          descricao={ja ? "Já tem" : undefined}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
        ))
      )}
    </div>
  );
}
