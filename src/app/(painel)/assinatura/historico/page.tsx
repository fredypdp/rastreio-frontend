import type { Metadata } from "next";
import AssinaturaHistoricoPainel from "@/components/paineis/assinatura/AssinaturaHistoricoPainel";

export const metadata: Metadata = { title: "Assinatura — Histórico de períodos" };

export default function Page() {
  return <AssinaturaHistoricoPainel />;
}
