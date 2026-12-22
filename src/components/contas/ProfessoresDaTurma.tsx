// src/components/contas/ProfessoresDaTurma.tsx
//
// Tarefa 53 (back-end Tarefa 150) — gestão de turma: o professor de cada matéria da turma.
// O vínculo professor-turma NÃO se faz no cadastro do professor: faz-se aqui, e só se pode
// escolher quem tem a disciplina (a matéria no ano acadêmico da turma). Um professor por
// matéria. Depois, o mesmo ponto recebe a gestão de horários.
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { turmaProfessoresService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useUserCookie } from "@/hooks/useUserCookie";
import { temPermissao } from "@/lib/perfil-efetivo";
import type { MateriaDaTurmaComProfessor } from "@/types/contas";
import { useTermos } from "@/hooks/useTermos";

const CLASSE_SELECT =
  "h-10 w-full min-w-[12rem] rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default function ProfessoresDaTurma({ codigoTurma, ativa }: { codigoTurma: string; ativa: boolean }) {
  const termos = useTermos();
  const { user } = useUserCookie();
  const podeVer = temPermissao(user, "professores.ver");
  const podeGerir = temPermissao(user, "professores.gerir");
  const [materias, setMaterias] = useState<MateriaDaTurmaComProfessor[] | null>(null);
  const [escolha, setEscolha] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      setMaterias((await turmaProfessoresService.listar(codigoTurma)).data.materias);
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os professores da turma."));
    }
  }, [codigoTurma]);

  useEffect(() => {
    if (podeVer) void carregar();
  }, [podeVer, carregar]);

  if (!podeVer) return null;

  const definir = async (m: MateriaDaTurmaComProfessor, professorId: string | null) => {
    setOcupado(m.materia_id);
    setErro(null);
    try {
      await turmaProfessoresService.definir(codigoTurma, m.materia_id, professorId);
      setEscolha((e) => ({ ...e, [m.materia_id]: "" }));
      await carregar();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível alterar o professor da turma."));
    } finally {
      setOcupado(null);
    }
  };

  return (
    <section aria-label="Professores da turma" className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
      <div>
        <h4 className="font-semibold text-gray-800 dark:text-white/90">Professores da turma</h4>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Escolha o professor de cada {termos.disciplina}. Só aparecem os professores que têm a disciplina (a {termos.disciplina} neste ano acadêmico); a disciplina atribui-se em{" "}
          <Link href="/professores" className="font-medium text-brand-600 hover:underline dark:text-brand-400">Professores</Link>.
        </p>
      </div>
      {erro && <Alert variant="error" title="Erro" message={erro} />}
      {!ativa && <p className="text-xs text-warning-600 dark:text-warning-400">Turma inativa: não é possível escolher professor.</p>}
      {materias === null ? (
        <p className="text-sm text-gray-500">Carregando…</p>
      ) : materias.length === 0 ? (
        <p className="text-sm text-gray-500">Esta turma ainda não tem {termos.disciplinas} ativas para o seu ano acadêmico. Crie-as em Cursos e {termos.Disciplinas} &gt; {termos.Disciplinas}.</p>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {materias.map((m) => {
            const outros = m.candidatos.filter((c) => c.id !== m.professor?.id);
            return (
              <li key={m.materia_id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-white/90">{m.materia}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {m.professor ? <>Professor: <b>{m.professor.nome}</b> ({m.professor.codigo})</> : "Sem professor"}
                  </p>
                </div>
                {podeGerir && ativa && (
                  <div className="flex flex-wrap items-center gap-2">
                    {outros.length > 0 ? (
                      <>
                        <select
                          aria-label={`Professor de ${m.materia}`}
                          className={CLASSE_SELECT}
                          value={escolha[m.materia_id] ?? ""}
                          onChange={(e) => setEscolha((s) => ({ ...s, [m.materia_id]: e.target.value }))}
                        >
                          <option value="">{m.professor ? "Trocar por…" : "Escolher professor…"}</option>
                          {outros.map((c) => (
                            <option key={c.id} value={c.id}>{c.nome} ({c.codigo})</option>
                          ))}
                        </select>
                        <Button size="sm" disabled={!escolha[m.materia_id] || ocupado === m.materia_id} onClick={() => definir(m, escolha[m.materia_id])}>
                          {m.professor ? "Trocar" : "Definir"}
                        </Button>
                      </>
                    ) : (
                      <span className="text-xs text-gray-500 dark:text-gray-400">{m.professor ? "Nenhum outro professor tem esta disciplina." : "Nenhum professor tem esta disciplina."}</span>
                    )}
                    {m.professor && (
                      <Button size="sm" variant="outline" disabled={ocupado === m.materia_id} onClick={() => definir(m, null)}>Retirar</Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
