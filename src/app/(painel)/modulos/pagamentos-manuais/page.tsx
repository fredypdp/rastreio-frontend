import type { Metadata } from "next";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import PagamentosManuaisPainel from "@/components/paineis/PagamentosManuaisPainel";

export const metadata: Metadata = { title: "Módulos — Pagamentos manuais" };

export default function Page() {
  return (
    <div className="space-y-4">
      <BotaoVoltar href="/modulos" destino="módulos" />
      <PagamentosManuaisPainel />
    </div>
  );
}
