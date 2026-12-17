// src/components/common/BotaoVoltar.tsx
//
// Tarefa 53 — o ÚNICO botão "Voltar" de subtela do painel. O modelo é o do botão
// "← Voltar para estudantes" (borda cinza, cantos arredondados, seta à esquerda, tema
// claro e escuro). Toda subtela usa este componente; nenhum outro estilo de "voltar".
//
// - `href`: navega com <Link> (subtela com rota própria).
// - `onClick`: subtela por estado local (fecha o formulário/detalhe).
// - `destino`: texto depois de "Voltar para" ("estudantes" -> "Voltar para estudantes").
//   Sem `destino`, o texto é "Voltar" (quando a subtela volta a um destino que varia).
"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";

export const CLASSE_BOTAO_VOLTAR =
  "inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-brand-700 dark:hover:bg-brand-900/20 dark:hover:text-brand-300";

interface BotaoVoltarProps {
  href?: string;
  onClick?: () => void;
  /** Destino do "Voltar para ...". */
  destino?: string;
  disabled?: boolean;
  className?: string;
}

export default function BotaoVoltar({ href, onClick, destino, disabled, className }: BotaoVoltarProps) {
  const classe = `${CLASSE_BOTAO_VOLTAR}${className ? ` ${className}` : ""}`;
  const conteudo = (
    <>
      <Icon icon="mdi:arrow-left" width={18} /> {destino ? `Voltar para ${destino}` : "Voltar"}
    </>
  );
  if (href && !onClick) {
    return (
      <Link href={href} className={classe}>
        {conteudo}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={classe}>
      {conteudo}
    </button>
  );
}
