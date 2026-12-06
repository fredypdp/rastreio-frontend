import type { Metadata } from "next";
import LandingContent from "@/components/landing/LandingContent";
import RedirecionarSeAutenticado from "@/components/landing/RedirecionarSeAutenticado";
import { DEMONSTRACAO_DIAS, SITE_LOCALE, SITE_NAME } from "@/lib/site";

const TITULO = "Spuri | Sistema de Gestão Acadêmica em Angola";
const DESCRICAO = `Plataforma de gestão acadêmica para escolas e universidades em Angola: notas, faltas, propinas e SMS num só sistema. Demonstração gratuita de ${DEMONSTRACAO_DIAS} dias.`;

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: DESCRICAO,
  keywords: [
    "Spuri",
    "sistema de gestão",
    "sistema de gestão acadêmica",
    "sistema de gestão académica",
    "plataforma de gestão acadêmica",
    "sistema de gestão Angola",
    "sistema de gestão angolano",
    "sistema de gestão acadêmica Angola",
    "sistema de gestão acadêmica angolano",
    "plataforma de gestão acadêmica Angola",
    "plataforma de gestão acadêmica angolana",
    "sistema de gestão escolar Angola",
    "gestão universitária Angola",
    "software para escolas e universidades",
    "pagamento de propinas Angola",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    title: TITULO,
    description: DESCRICAO,
  },
  twitter: {
    card: "summary_large_image",
    title: TITULO,
    description: DESCRICAO,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 },
  },
};

// Página única para todos os públicos, renderizada no servidor: o conteúdo já
// vem no HTML, que é o que motores de busca e IAs leem.
export default function LandingPage() {
  return (
    <>
      <RedirecionarSeAutenticado />
      <LandingContent />
    </>
  );
}
