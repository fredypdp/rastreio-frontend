import type { Metadata } from "next";
import { SubtelaPanel } from "@/components/paineis/financeiroShared";
import AvisoRegrasEmRevisao from "@/components/paineis/AvisoRegrasEmRevisao";
import { ACOES_DE_COBRANCA_ATIVAS } from "@/lib/regras-em-revisao";
import AnularReativarMensalidadePainel from "@/components/paineis/AnularReativarMensalidadePainel";

export const metadata: Metadata = {
  title: "Finanças - Reativar Obrigação",
  description: "Reativar uma obrigação de mensalidade anulada anteriormente no Spuri.",
};

export default function ReativarMensalidadePage() {
  // Tarefa 53: regras em revisão (Parte 12 do Plano de Atualizações 2).
  if (!ACOES_DE_COBRANCA_ATIVAS) {
    return (
      <SubtelaPanel title="Reativar obrigação" icon="mdi:reload" onVoltar="/financas/gestao-cobrancas">
        <AvisoRegrasEmRevisao />
      </SubtelaPanel>
    );
  }
  return <AnularReativarMensalidadePainel acao="reativar" />;
}
