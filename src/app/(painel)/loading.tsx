import EsqueletoDaPagina from "@/components/common/EsqueletoDaPagina";

// Sem este ficheiro, a navegação para uma rota dinâmica só acontecia depois de o
// servidor responder.
export default function Loading() {
  return <EsqueletoDaPagina />;
}
