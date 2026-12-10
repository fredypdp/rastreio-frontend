import { CONTACTO_EMAIL, FUNDADOR, INSTAGRAM_URL, MORADA, SITE_NAME, SITE_URL } from "@/lib/site";
import { modulos, perguntas } from "@/data/landing";

/**
 * Dados estruturados (schema.org) da landing: ajudam motores de busca e IAs a
 * perceber QUEM é o Spuri, O QUE faz e QUE perguntas responde. Tudo aqui
 * repete o que está visível na página — nada é dito só para os robôs.
 */
export default function LandingJsonLd() {
  const organizacaoId = `${SITE_URL}/#organizacao`;
  const siteId = `${SITE_URL}/#site`;

  const grafo = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizacaoId,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/images/logo/logo.png`,
        email: CONTACTO_EMAIL,
        sameAs: [INSTAGRAM_URL],
        description:
          "Plataforma de gestão acadêmica para escolas e universidades, desenvolvida em Luanda, Angola.",
        address: {
          "@type": "PostalAddress",
          streetAddress: MORADA.bairro,
          addressLocality: MORADA.cidade,
          addressCountry: MORADA.codigoPais,
        },
        areaServed: { "@type": "Country", name: MORADA.pais },
        founder: { "@type": "Person", name: FUNDADOR.nome, jobTitle: FUNDADOR.cargo },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "vendas",
          email: CONTACTO_EMAIL,
          availableLanguage: ["pt"],
          areaServed: MORADA.codigoPais,
        },
      },
      {
        "@type": "WebSite",
        "@id": siteId,
        url: SITE_URL,
        name: SITE_NAME,
        inLanguage: "pt-AO",
        publisher: { "@id": organizacaoId },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: SITE_NAME,
        alternateName: ["Spuri - Plataforma de Gestão Acadêmica", "Spuri Gestão Académica"],
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Sistema de gestão acadêmica",
        operatingSystem: "Web",
        url: SITE_URL,
        inLanguage: "pt-AO",
        description:
          "Sistema de gestão acadêmica que conecta escolas e universidades num único ecossistema digital: estudantes, turmas, matrículas, notas, assiduidade, propinas, facturação e comunicação.",
        featureList: modulos.map((m) => m.nome),
        areaServed: { "@type": "Country", name: MORADA.pais },
        provider: { "@id": organizacaoId },
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#perguntas-frequentes`,
        inLanguage: "pt-AO",
        mainEntity: perguntas.map((p) => ({
          "@type": "Question",
          name: p.pergunta,
          acceptedAnswer: { "@type": "Answer", text: p.resposta },
        })),
      },
    ],
  };

  // "<" escapado para o conteúdo nunca poder fechar a tag <script>.
  const json = JSON.stringify(grafo).replace(/</g, "\\u003c");

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
