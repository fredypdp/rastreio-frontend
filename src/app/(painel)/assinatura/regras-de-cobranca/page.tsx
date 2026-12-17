import type { Metadata } from "next";
import RegrasDeCobrancaPainel from "@/components/paineis/assinatura/RegrasDeCobrancaPainel";

export const metadata: Metadata = { title: "Assinatura — Como funciona a cobrança" };

export default function Page() {
  return <RegrasDeCobrancaPainel />;
}
