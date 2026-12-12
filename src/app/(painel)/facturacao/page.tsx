import type { Metadata } from "next";
import FacturacaoPainel from "@/components/paineis/FacturacaoPainel";

export const metadata: Metadata = {
  title: "Facturação",
  description: "Configure o Ulemo e acompanhe as facturas, recibos e notas de crédito emitidos.",
};

export default function FacturacaoPage() {
  return <FacturacaoPainel />;
}
