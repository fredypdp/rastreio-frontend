"use client";

import React, { useEffect, useState } from "react";
import SearchableSelect from "@/components/form/SearchableSelect";
import { academiaService } from "@/lib/api/services";
import type { FiltrosDeEnvio, TipoDeDestinatario } from "@/types/modulos";

export const TIPOS: { id: TipoDeDestinatario; nome: string }[] = [
  { id: "encarregado", nome: "Encarregados" },
  { id: "estudante", nome: "Estudantes" },
  { id: "professor", nome: "Professores" },
  { id: "secretario", nome: "Secretários" },
];

type Opcao = { id: string; nome: string };

export const campo = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

function Seletor({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: string; opcoes: Opcao[]; aoMudar: (v: string) => void }) {
  return (
    <div className="block text-sm text-gray-700 dark:text-gray-300">
      {rotulo}
      <div className="mt-1"><SearchableSelect ariaLabel={rotulo} value={valor} onChange={(v) => aoMudar(v)} options={[{ value: "", label: "Todos" }, ...opcoes.map((o) => ({ value: o.id, label: o.nome }))]} /></div>
    </div>
  );
}

/** Filtros de público do SMS (Partes 26 e 27). */
export default function FiltrosDeDestinatarios({
  filtros,
  aoMudar: filtrar,
  tiposPermitidos,
}: {
  filtros: FiltrosDeEnvio;
  aoMudar: (parcial: Partial<FiltrosDeEnvio>) => void;
  /** Ausente: todos os tipos. */
  tiposPermitidos?: TipoDeDestinatario[];
}) {
  const [cursos, setCursos] = useState<Opcao[]>([]);
  const [turmas, setTurmas] = useState<Opcao[]>([]);
  const [disciplinas, setDisciplinas] = useState<Opcao[]>([]);
  const [servicos, setServicos] = useState<Opcao[]>([]);
  useEffect(() => {
    // Cada lista é um filtro opcional: a falta de uma não impede o envio.
    academiaService.listarCursos().then((r) => setCursos(r.cursos ?? [])).catch(() => setCursos([]));
    academiaService.listarTurmas().then((r) => setTurmas((r.turmas ?? []).map((t) => ({ id: t.id, nome: t.codigo_turma })))).catch(() => setTurmas([]));
    academiaService.listarMaterias().then((r) => setDisciplinas(r.materias ?? [])).catch(() => setDisciplinas([]));
    academiaService
      .listarServicosAcademia()
      .then((r) =>
        setServicos([
          ...(r.transporte?.persistido ? [{ id: r.transporte.id, nome: "Transporte" }] : []),
          ...(r.atividades ?? []).map((a) => ({ id: a.id, nome: a.nome })),
        ]),
      )
      .catch(() => setServicos([]));
  }, []);

  return (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-300">
            {TIPOS.filter((t) => !tiposPermitidos || tiposPermitidos.includes(t.id)).map((t) => (
              <label key={t.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={filtros.tipos.includes(t.id)}
                  onChange={(e) => filtrar({ tipos: e.target.checked ? [...filtros.tipos, t.id] : filtros.tipos.filter((x) => x !== t.id) })}
                />
                {t.nome}
              </label>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Seletor
              rotulo="Nível"
              valor={filtros.nivel ?? ""}
              opcoes={[
                { id: "fundamental", nome: "Fundamental" },
                { id: "medio", nome: "Médio" },
                { id: "superior", nome: "Superior" },
              ]}
              aoMudar={(v) => filtrar({ nivel: v as FiltrosDeEnvio["nivel"] })}
            />
            <Seletor rotulo="Curso" valor={filtros.curso_id ?? ""} opcoes={cursos} aoMudar={(v) => filtrar({ curso_id: v })} />
            <Seletor rotulo="Turma ou grupo" valor={filtros.turma_id ?? ""} opcoes={turmas} aoMudar={(v) => filtrar({ turma_id: v })} />
            <Seletor rotulo="Disciplina" valor={filtros.disciplina_id ?? ""} opcoes={disciplinas} aoMudar={(v) => filtrar({ disciplina_id: v })} />
            <Seletor rotulo="Serviço" valor={filtros.servico_id ?? ""} opcoes={servicos} aoMudar={(v) => filtrar({ servico_id: v })} />
            <Seletor
              rotulo="Mensalidades"
              valor={filtros.financeiro ?? ""}
              opcoes={[
                { id: "em_dia", nome: "Em dia" },
                { id: "em_atraso", nome: "Em atraso" },
              ]}
              aoMudar={(v) => filtrar({ financeiro: v as FiltrosDeEnvio["financeiro"] })}
            />
            <Seletor
              rotulo="Gênero"
              valor={filtros.genero ?? ""}
              opcoes={[
                { id: "masculino", nome: "Masculino" },
                { id: "feminino", nome: "Feminino" },
              ]}
              aoMudar={(v) => filtrar({ genero: v })}
            />
            <Seletor
              rotulo="Situação"
              valor={filtros.situacao ?? ""}
              opcoes={[
                { id: "ativo", nome: "Ativos" },
                { id: "inativo", nome: "Inativos" },
              ]}
              aoMudar={(v) => filtrar({ situacao: v as FiltrosDeEnvio["situacao"] })}
            />
            <label className="block text-sm text-gray-700 dark:text-gray-300">
              Ano (como está no cadastro)
              <input className={`${campo} mt-1`} value={filtros.ano ?? ""} onChange={(e) => filtrar({ ano: e.target.value })} />
            </label>
          </div>
        </div>
  );
}
