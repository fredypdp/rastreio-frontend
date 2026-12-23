// Plano 2, Parte 32 — selo único do recálculo, mostrado junto do resultado em todas
// as telas de avaliação. Em destaque quando o resultado mudou; discreto quando só a
// nota mudou.
"use client";

import Icon from "@/components/ui/Icon";
import { descreverRecalculo } from "@/lib/recalculo";
import type { AvaliacaoFinal } from "@/types/api";

export default function SeloRecalculo({ avaliacao }: { avaliacao: AvaliacaoFinal }) {
  const r = descreverRecalculo(avaliacao);
  if (!r) return null;
  return (
    <div className="mt-1 max-w-xs whitespace-normal text-xs text-gray-500 dark:text-gray-400">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
          r.mudouResultado
            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
            : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
        }`}
      >
        <Icon icon="mdi:refresh" width={12} />
        Recalculada{r.data ? ` em ${r.data}` : ""}
      </span>
      <p className="mt-1">
        {r.antes ? `Antes: ${r.antes}. ` : ""}Agora: {r.agora}.
      </p>
      {r.motivo && <p>{r.motivo}</p>}
      {r.avisos.map((aviso) => (
        <p key={aviso} className="font-medium">{aviso}</p>
      ))}
    </div>
  );
}

export function FiltroSoRecalculadas({ marcado, onChange }: { marcado: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
      <input type="checkbox" checked={marcado} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
      Só recalculadas
    </label>
  );
}
