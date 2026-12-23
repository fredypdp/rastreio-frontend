// src/lib/situacao-academica.ts
//
// Parte 33 do Plano de Atualizações 2 — os nomes completos das três ações de situação acadêmica,
// num só lugar: abas, seletor, tabela, confirmações e mensagens saem daqui.
import type { SolicitacaoStatusAcademicoTipo } from "@/types/api";

export const NOMES_SITUACAO_ACADEMICA: Record<SolicitacaoStatusAcademicoTipo, string> = {
  interrupcao: "Interrupção do percurso acadêmico",
  desvinculacao: "Desvinculação acadêmica",
  revinculacao: "Revinculação acadêmica",
};
