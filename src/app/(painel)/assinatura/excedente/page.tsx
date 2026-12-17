import type { Metadata } from "next";
import AssinaturaExcedentePainel from "@/components/paineis/assinatura/AssinaturaExcedentePainel";

export const metadata: Metadata = { title: "Assinatura — Mais estudantes (excedente)" };

export default function Page() {
  return <AssinaturaExcedentePainel />;
}
