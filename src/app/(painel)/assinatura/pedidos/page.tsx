import type { Metadata } from "next";
import AssinaturaPedidosPainel from "@/components/paineis/assinatura/AssinaturaPedidosPainel";

export const metadata: Metadata = { title: "Assinatura — Pedidos e pagamentos" };

export default function Page() {
  return <AssinaturaPedidosPainel />;
}
