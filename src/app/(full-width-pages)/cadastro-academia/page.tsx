import type { Metadata } from "next";
import PageContent from "./PageContent";

// Tarefa 53: página do cadastro independente de academia. NÃO é exposta pela plataforma (sem link
// em menu, landing ou sitemap) e fica fora dos buscadores: o endereço é enviado diretamente aos
// clientes. O pedido vira uma solicitação que um administrador aprova ou reprova.
export const metadata: Metadata = {
  title: "Cadastro de instituição",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PageContent />;
}
