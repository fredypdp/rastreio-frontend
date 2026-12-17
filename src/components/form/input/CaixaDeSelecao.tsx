// src/components/form/input/CaixaDeSelecao.tsx
//
// Tarefa 53 — caixa de seleção "em cartão": a linha inteira é clicável, o marcador é grande, o
// estado marcado se vê de longe e há espaço para uma descrição. Substitui os checkboxes soltos
// dos formulários (permissões do secretário, disciplinas do professor...).
"use client";

import React from "react";

interface CaixaDeSelecaoProps {
  checked: boolean;
  onChange: (marcado: boolean) => void;
  rotulo: React.ReactNode;
  descricao?: React.ReactNode;
  disabled?: boolean;
  /** Tamanho compacto (listas longas). */
  compacta?: boolean;
  className?: string;
}

export default function CaixaDeSelecao({ checked, onChange, rotulo, descricao, disabled, compacta, className = "" }: CaixaDeSelecaoProps) {
  return (
    <label
      className={`group flex select-none items-start gap-3 rounded-lg border transition ${compacta ? "px-3 py-2" : "px-4 py-3"} ${
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
      } ${
        checked
          ? "border-brand-400 bg-brand-50 dark:border-brand-500/60 dark:bg-brand-500/10"
          : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-gray-600"
      } has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500/40 ${className}`}
    >
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${
          checked ? "border-brand-500 bg-brand-500 text-white" : "border-gray-300 bg-white text-transparent dark:border-gray-600 dark:bg-gray-900"
        }`}
      >
        <svg viewBox="0 0 14 14" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7.5l2.5 2.5L11 4.5" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-gray-800 dark:text-white/90">{rotulo}</span>
        {descricao && <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{descricao}</span>}
      </span>
    </label>
  );
}
