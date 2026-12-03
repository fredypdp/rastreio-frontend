import ModuloAssinaturaPainel from "@/components/paineis/ModuloAssinaturaPainel";

export default async function Page({ params }: { params: Promise<{ modulo: string }> }) {
  const { modulo } = await params;
  return <ModuloAssinaturaPainel modulo={modulo} />;
}
