import type { Metadata } from "next";
import { SubtelaPanel } from "@/components/paineis/financeiroShared";
import AvisoRegrasEmRevisao from "@/components/paineis/AvisoRegrasEmRevisao";
import { ACOES_DE_COBRANCA_ATIVAS } from "@/lib/regras-em-revisao";
import AnularReativarMensalidadePainel from "@/components/paineis/AnularReativarMensalidadePainel";

export const metadata: Metadata = {
  title: "Finanças - Anular Obrigação",
  description: "Anular uma mensalidade pontual de um estudante no Spuri.",
};

export default function AnularMensalidadePage() {
  // Tarefa 53: regras em revisão (Parte 12 do Plano de Atualizações 2).
  if (!ACOES_DE_COBRANCA_ATIVAS) {
    return (
      <SubtelaPanel title="Anular obrigação" icon="mdi:close-circle-outline" onVoltar="/financas/gestao-cobrancas">
        <AvisoRegrasEmRevisao />
      </SubtelaPanel>
    );
  }
  return <AnularReativarMensalidadePainel acao="anular" />;
}
