// src/lib/site.ts
// Constantes públicas do site, partilhadas pela landing page, pelo sitemap,
// pelo robots.txt, pelos dados estruturados (JSON-LD) e pela imagem de partilha.

const URL_PADRAO = "https://spuri.ao";

/**
 * Endereço público canónico do site, sem barra final. Vem de
 * NEXT_PUBLIC_APP_URL (a mesma variável usada nos links dos e-mails); sem ela,
 * usa o domínio da marca. Definir esta variável com o domínio FINAL em
 * produção é o que faz canonical, sitemap e dados estruturados apontarem
 * para o endereço certo.
 */
function resolverSiteUrl(): string {
  const configurado = (process.env.NEXT_PUBLIC_APP_URL ?? "").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(configurado) ? configurado : URL_PADRAO;
}

export const SITE_URL = resolverSiteUrl();
export const SITE_NAME = "Spuri";
export const SITE_LOCALE = "pt_AO";

export const CONTACTO_EMAIL = "spuriartipan@gmail.com";
export const DEMONSTRACAO_DIAS = 15;

export const INSTAGRAM_HANDLE = "@spuri.ao";
export const INSTAGRAM_URL = "https://www.instagram.com/spuri.ao/";

export const FUNDADOR = { nome: "Fredy Luís", cargo: "CEO e Fundador" } as const;
export const MORADA = { bairro: "Cidade do Kilamba", cidade: "Luanda", pais: "Angola", codigoPais: "AO" } as const;

/** Rotas privadas ou sem valor para pesquisa: ficam fora do rastreio. */
export const ROTAS_PRIVADAS = [
  "/api/",
  "/painel",
  "/academias",
  "/administradores",
  "/armazenamento",
  "/assinatura",
  "/auditoria",
  "/avaliacoes",
  "/comunicacao",
  "/configuracoes",
  "/dominis/",
  "/encarregado",
  "/esqueci-senha",
  "/estudantes",
  "/faltas",
  "/financas",
  "/gerenciamento",
  "/login",
  "/notas",
  "/pagamentos",
  "/perfil",
  "/professor",
  "/professores",
  "/recuperar-senha/",
  "/secretarios",
  "/servicos-extras",
  "/solicitacoes",
  "/solicitacoes-nif",
  "/testes",
  "/trocar-senha",
  "/verificar-email",
] as const;
