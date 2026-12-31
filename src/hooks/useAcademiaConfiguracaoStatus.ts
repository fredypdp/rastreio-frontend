"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { academiaService } from "@/lib/api/services";
import { tokenStorage } from "@/lib/api";
import { useUserType } from "@/hooks/useRoutePermission";
import type { ConfiguracaoStatusResponse } from "@/types/api";

import { aplicarTermos } from "@/lib/termos";
export type ConfiguracaoGuiaStepId = "email-verificacao" | "ano-letivo" | "cursos" | "materias" | "turmas" | "estudantes" | "estudantes-turmas" | "limite-faltas";

export interface ConfiguracaoGuiaStep {
  id: ConfiguracaoGuiaStepId;
  title: string;
  description: string;
  href: string;
  completed: boolean;
  unlocked: boolean;
  current: boolean;
  details: string;
  /** Não bloqueia os seguintes nem conta no «X de Y». */
  opcional?: boolean;
}

// NOTE: toda a lógica de cálculo de cobertura vive no back end
// (GET /academia/configuracao-status). O front só lê os booleanos/contagens.
//
// Tarefa 52 — o guia é GENERALISTA (só as configurações gerais para a academia usar a
// plataforma, sem depender de um módulo) e segue a ORDEM DE DEPENDÊNCIA: primeiro o que
// não depende de nada, depois o que depende do passo anterior:
//   e-mail → ano letivo → limite de faltas (opcional) → cursos → matérias (dependem dos cursos) → turmas → estudantes → estudantes nas turmas.
// No superior não há passos de avaliação final: ela é fixa no código (Plano 2, Parte 3) e
// o guia (PDF) tem página própria. O limite de faltas é opcional e não bloqueia.
export function montarPassosDoGuia(status: ConfiguracaoStatusResponse | null, nivel?: string, nivelEscolar?: string, emailVerificado = false, email?: string): ConfiguracaoGuiaStep[] {
  const s = status?.steps;
  const needsCourses = nivel === "superior" || (nivel === "escola" && ["medio", "misto"].includes(nivelEscolar ?? ""));

  const base = (id: ConfiguracaoGuiaStepId, title: string, description: string, href: string, completed: boolean, details: string): ConfiguracaoGuiaStep => ({ id, title: aplicarTermos(title, nivel), description: aplicarTermos(description, nivel), href, completed, details: aplicarTermos(details, nivel), unlocked: false, current: false });

  const anoLetivoCompleted = Boolean(s?.["ano-letivo"]?.completed);
  const cursosTotalAtivos = s?.cursos?.total_ativos ?? 0;
  const materiasCompleted = Boolean(s?.materias?.completed);
  const turmasCompleted = Boolean(s?.turmas?.completed);
  const estudantesTotal = s?.estudantes?.total ?? 0;
  const estudantesCompleted = Boolean(s?.estudantes?.completed);
  const estudantesTurmasCompleted = Boolean(s?.["estudantes-turmas"]?.completed);

  const steps: ConfiguracaoGuiaStep[] = [
    base(
      "email-verificacao",
      "Verificar e-mail",
      "Envie o e-mail de verificação para confirmar o endereço da instituição antes de continuar.",
      "",
      emailVerificado,
      emailVerificado
        ? "E-mail da instituição verificado."
        : email
          ? `Será enviado um link de verificação para ${email}.`
          : "Cadastre um e-mail para a instituição antes de solicitar a verificação.",
    ),
    base("ano-letivo", "Definir ano letivo", "Ative o primeiro ciclo letivo da instituição.", "/configuracoes/ano-letivo", anoLetivoCompleted, anoLetivoCompleted ? "Ano letivo ativo encontrado." : "Nenhum ano letivo ativo encontrado."),
  ];
  // Passo opcional, logo depois do ano letivo (Plano 2, Parte 35).
  const limite = s?.["limite-faltas"];
  if (limite) {
    steps.push({ ...base("limite-faltas", "Configurar o limite de faltas", "Defina o limite de faltas por período e, se quiser, a reprovação por faltas. Pode fazê-lo mais tarde.", "/faltas/configuracoes", limite.completed, limite.completed ? "Limite de faltas definido." : "Sem limite definido."), opcional: true });
  }
  if (needsCourses) steps.push(base("cursos", "Criar cursos", "Cadastre os cursos da sua instituição", "/gerenciamento/cursos", cursosTotalAtivos > 0, `${cursosTotalAtivos} curso(s) ativo(s).`));
  steps.push(
    base("materias", "Criar matérias", "Garanta matérias para cada ano acadêmico ofertado.", "/gerenciamento/materias-disciplinares", materiasCompleted, "Cobertura exigida para cada ano ofertado e, no superior, para cada período (semestre) do curso."),
    base("turmas", "Criar turmas", "Crie turmas ativas para cada ano acadêmico ofertado, exceto o 4º ano médio.", "/gerenciamento/turmas", turmasCompleted, "Cobertura exigida para cada ano ofertado, exceto o 4º ano médio."),
    base("estudantes", "Cadastrar estudantes", "Tenha ao menos um estudante cadastrado em cada nível da instituição.", "/estudantes/cadastrar", estudantesCompleted, `${estudantesTotal} estudante(s) encontrado(s), sem filtro de status.`),
    base("estudantes-turmas", "Adicionar estudantes às turmas", "Para cada ano acadêmico da sua instituição, exceto o 4º ano médio, vincule pelo menos um estudante a uma turma.", "/gerenciamento/turmas", estudantesTurmasCompleted, "Cobertura exigida para cada ano ofertado, exceto o 4º ano médio."),
  );

  let previousCompleted = true;
  let currentAssigned = false;
  return steps.map((step) => {
    if (step.opcional) return { ...step, unlocked: true, current: false };
    const unlocked = previousCompleted;
    const current = unlocked && !step.completed && !currentAssigned;
    if (current) currentAssigned = true;
    previousCompleted = previousCompleted && step.completed;
    return { ...step, unlocked, current };
  });
}

export function useAcademiaConfiguracaoStatus() {
  const { user, isAcademia } = useUserType();
  const [status, setStatus] = useState<ConfiguracaoStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const nivel = user?.academia?.nivel;
  const nivelEscolar = user?.academia?.nivel_escolar;

  // O guia é da conta da instituição: o secretário não o vê, por isso nem se consulta.
  const ativo = isAcademia && user?.tipo_real !== "secretario" && Boolean(nivel);

  const reload = useCallback(async () => {
    if (!ativo) return;
    setLoading(true); setError(null);
    const token = tokenStorage.get() || undefined;
    try {
      const response = await academiaService.getConfiguracaoStatus(token);
      setStatus(response);
    } catch (err) { setError(err instanceof Error ? err : new Error("Não foi possível carregar o guia.")); }
    finally { setLoading(false); }
  }, [ativo]);

  useEffect(() => { reload(); }, [reload]);
  const steps = useMemo(() => montarPassosDoGuia(status, nivel, nivelEscolar, Boolean(user?.academia?.email_verificado), user?.academia?.email), [status, nivel, nivelEscolar, user?.academia?.email, user?.academia?.email_verificado]);
  const obrigatorios = steps.filter((step) => !step.opcional);
  const completedCount = obrigatorios.filter((step) => step.completed).length;
  return { steps, completedCount, totalCount: obrigatorios.length, nextStep: steps.find((step) => step.current) ?? null, loading: ativo && loading, error, retry: reload, mutate: reload };
}
