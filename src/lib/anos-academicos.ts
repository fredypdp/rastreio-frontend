// src/lib/anos-academicos.ts
//
// Tarefa 53 — rótulo legível de um ano acadêmico ("3_ano_medio" -> "3º ano médio").

const NIVEL: Record<string, string> = { fundamental: "fundamental", medio: "médio", superior: "superior" };

export function rotuloDoAno(ano: string): string {
  const m = /^(\d+)_ano_(fundamental|medio|superior)$/.exec(ano);
  if (!m) return ano.replace(/_/g, " ");
  return `${m[1]}º ano ${NIVEL[m[2]]}`;
}

/** Nível ("fundamental" | "medio" | "superior") de um ano acadêmico, ou "". */
export function nivelDoAno(ano: string): string {
  return /^\d+_ano_(fundamental|medio|superior)$/.exec(ano)?.[1] ?? "";
}
