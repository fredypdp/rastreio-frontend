import type { Metadata } from "next";
import ModuloAssinaturaPainel from "@/components/paineis/ModuloAssinaturaPainel";
import { NOME_DO_MODULO } from "@/lib/modulos/rotas";
import type { ModuloId } from "@/types/modulos";

type Params = { params: Promise<{ modulo: string }> };

// Título da aba: "Assinatura — Módulo de {nome do módulo}" (Tarefa 53).
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { modulo } = await params;
  const nome = NOME_DO_MODULO[modulo as ModuloId];
  return { title: nome ? `Assinatura — Módulo de ${nome}` : "Assinatura" };
}

export default async function Page({ params }: Params) {
  const { modulo } = await params;
  return <ModuloAssinaturaPainel modulo={modulo} />;
}
