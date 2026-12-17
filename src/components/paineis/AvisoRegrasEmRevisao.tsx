"use client";

import Alert from "@/components/ui/alert/Alert";
import { AVISO_REGRAS_EM_REVISAO } from "@/lib/regras-em-revisao";

/** Aviso padrão das ações de cobrança desativadas (Tarefa 53). */
export default function AvisoRegrasEmRevisao({ className }: { className?: string }) {
  return (
    <div className={className} role="status">
      <Alert variant="warning" title="Ação temporariamente desativada" message={AVISO_REGRAS_EM_REVISAO} />
    </div>
  );
}
