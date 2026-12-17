import type { Metadata } from "next";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import ModulosPrecosPainel from "@/components/paineis/ModulosPrecosPainel";

export const metadata: Metadata = { title: "Módulos — Preços" };

export default function Page() {
  return (
    <div className="space-y-4">
      <BotaoVoltar href="/modulos" destino="módulos" />
      <ModulosPrecosPainel />
    </div>
  );
}
