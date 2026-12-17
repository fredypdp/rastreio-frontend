// src/data/modulos-recursos.ts
//
// Tarefa 53 — recursos de cada módulo, para a subtela do módulo em /assinatura/[modulo].
// Fonte única: o texto da landing (já escrito sem detalhes de tecnologia), para o painel e o
// site nunca divergirem.
import { modulos as modulosDaLanding } from "@/data/landing";
import type { ModuloId } from "@/types/modulos";

export interface RecursoDoModulo {
  texto: string;
  /** "em-desenvolvimento": ainda não disponível. */
  estado?: string;
}

const idDaLanding = (id: ModuloId): string => id.replace(/_/g, "-");

export function recursosDoModulo(id: ModuloId): RecursoDoModulo[] {
  const m = modulosDaLanding.find((x) => x.id === idDaLanding(id));
  return (m?.recursos ?? []) as RecursoDoModulo[];
}

export function resumoDoModulo(id: ModuloId): string {
  return modulosDaLanding.find((x) => x.id === idDaLanding(id))?.resumo ?? "";
}
