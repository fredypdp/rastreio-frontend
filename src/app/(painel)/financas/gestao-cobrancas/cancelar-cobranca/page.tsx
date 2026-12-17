import type { Metadata } from "next";
import { SubtelaPanel } from "@/components/paineis/financeiroShared";
import AvisoRegrasEmRevisao from "@/components/paineis/AvisoRegrasEmRevisao";
import { ACOES_DE_COBRANCA_ATIVAS } from "@/lib/regras-em-revisao";
import CancelarCobrancaPainel from "@/components/paineis/CancelarCobrancaPainel";

export const metadata: Metadata = {
  title: "Finanças - Cancelar Cobrança",
  description: "Cancelar uma cobrança já gerada de um estudante no Spuri.",
};

export default function CancelarCobrancaPage() {
  // Tarefa 53: regras em revisão (Parte 12 do Plano de Atualizações 2).
  if (!ACOES_DE_COBRANCA_ATIVAS) {
    return (
      <SubtelaPanel title="Cancelar cobrança" icon="mdi:receipt-text-remove-outline" onVoltar="/financas/gestao-cobrancas">
        <AvisoRegrasEmRevisao />
      </SubtelaPanel>
    );
  }
  return <CancelarCobrancaPainel />;
}
