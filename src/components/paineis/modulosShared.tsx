// src/components/paineis/modulosShared.tsx
//
// Parte 9 — formatação e rótulos compartilhados pelas telas de assinatura.

import type { EstadoModulo, OrigemPeriodo, PeriodoAssinatura, PlanoId } from "@/types/modulos";

export const formatarData = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-PT") : "—");

export const NOME_DO_PLANO: Record<PlanoId, string> = {
  mensal: "Mensal",
  trimestral: "Trimestral",
  semestral: "Semestral",
  anual: "Anual",
  demonstracao: "Demonstração gratuita",
};

export const NOME_DA_ORIGEM: Record<OrigemPeriodo, string> = {
  plataforma: "Contratado na plataforma",
  manual: "Ativado manualmente",
  demonstracao: "Demonstração gratuita",
};

/** Dias que faltam para o fim (arredondado para cima), nunca negativo. */
export function diasRestantes(fim?: string | null, agora: number = Date.now()): number {
  if (!fim) return 0;
  const ms = new Date(fim).getTime() - agora;
  return ms > 0 ? Math.ceil(ms / 86_400_000) : 0;
}

export type SituacaoPeriodo = "em_curso" | "futuro" | "terminado" | "cancelado";

export function situacaoDoPeriodo(p: PeriodoAssinatura, agora: number = Date.now()): SituacaoPeriodo {
  if (p.cancelado_em) return "cancelado";
  if (new Date(p.fim).getTime() <= agora) return "terminado";
  if (new Date(p.inicio).getTime() > agora) return "futuro";
  return "em_curso";
}

export const ROTULO_DA_SITUACAO: Record<SituacaoPeriodo, string> = {
  em_curso: "Em curso",
  futuro: "Já pago, começa depois",
  terminado: "Terminado",
  cancelado: "Cancelado",
};

/** Resumo curto do estado para o cartão do módulo. */
export function resumoDoEstado(e: EstadoModulo): string {
  if (e.modulo === "comunicacao" && e.sms_restantes !== undefined) return `${e.sms_restantes.toLocaleString("pt-PT")} SMS disponíveis`;
  if (!e.ativo) return "Não contratado";
  if (e.origem === "demonstracao") return `Demonstração gratuita · faltam ${diasRestantes(e.fim)} dia(s)`;
  return `Plano ${e.plano ? NOME_DO_PLANO[e.plano].toLowerCase() : ""} · até ${formatarData(e.fim)}`;
}
