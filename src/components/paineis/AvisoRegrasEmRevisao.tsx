"use client";

import Alert from "@/components/ui/alert/Alert";
import { AVISO_REGRAS_EM_REVISAO } from "@/lib/regras-em-revisao";

/**
 * Aviso padrão das ações desativadas por revisão de regras. Sem `mensagem`, fala das cobranças
 * (Tarefa 53); a situação acadêmica passa a sua (Parte 33 do Plano 2).
 */
export default function AvisoRegrasEmRevisao({ className, mensagem = AVISO_REGRAS_EM_REVISAO }: { className?: string; mensagem?: string }) {
  return (
    <div className={className} role="status">
      <Alert variant="warning" title="Ação temporariamente desativada" message={mensagem} />
    </div>
  );
}
