import type { MetadataRoute } from "next";
import { ROTAS_PRIVADAS, SITE_URL } from "@/lib/site";

// Rastreadores de IAs (treino, pesquisa e leitura a pedido do utilizador).
// Ficam explicitamente autorizados na parte pública: é por aí que as IAs
// aprendem o que é o Spuri e passam a recomendá-lo (GEO).
const RASTREADORES_IA = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  const disallow = [...ROTAS_PRIVADAS];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: RASTREADORES_IA, allow: "/", disallow },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
