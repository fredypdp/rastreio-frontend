import type { Metadata } from "next";
import ModulosGerenciamentoPainel from "@/components/paineis/ModulosGerenciamentoPainel";

export const metadata: Metadata = { title: "Módulos" };

export default function Page() {
  return <ModulosGerenciamentoPainel />;
}
