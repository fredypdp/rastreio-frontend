# (feito) Tarefa 48 — Landing page única otimizada para SEO, AEO e GEO (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `fc96078` (feat(painel): pagamento manual com motivo, servicos extras e tela do FPP (tarefa 47))
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** nenhuma dependência do `rastreio-backend` — não há tarefa irmã no backend e nenhum arquivo do backend foi tocado. Qualquer ordem. A variável `NEXT_PUBLIC_APP_URL` da Vercel tem de ser o domínio público final (`https://spuri.ao`), porque é ela que fixa o canonical, o sitemap e os dados estruturados.

---

## Contexto

Pedido: a landing page (`/`) passa a existir para aparecer em buscas (SEO), nas respostas escritas pelo buscador (AEO) e nas recomendações de IAs (GEO) para termos como "Spuri", "sistema de gestão", "sistema de gestão acadêmica" e "plataforma de gestão acadêmica", com e sem "Angola/angolano". Junto com isso:

1. a vista diferente por perfil (estudante, colégio pequeno/médio, colégio grande, ensino superior) acaba — é **uma única página para todos**;
2. os três cartões genéricos abaixo da animação mudam;
3. tudo o que ficava abaixo desses cartões, até "O que nos torna únicos", dá lugar à exibição dos **módulos e seus recursos, sem preços**;
4. o cartão "Notas, faltas e propinas da sua instituição, sempre à mão." dá lugar a um CTA por e-mail para pedir uma **demonstração gratuita de 15 dias**.

Causa estrutural que impedia a indexação: `LandingPageClient` era um componente de navegador que devolvia **vazio** até ler o perfil guardado em `localStorage`/URL. O HTML que o servidor enviava a robôs e IAs não tinha nenhum texto da página, e o portão "diga-nos quem é" cobria tudo. Os "15 dias" vêm do backend (`DiasDemonstracao = 15` em `internal/modulos/catalogo.go`; a demonstração ativa Gestão Acadêmica e Finanças).

## O que foi atualizado e onde

**4 arquivos alterados + 10 novos + 3 apagados.**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/app/page.tsx` | `metadata` (linha 9) e `LandingPage` (linha 52) | Deixa de ser um invólucro com `Suspense`: renderiza a landing no servidor. Título "Spuri \| Sistema de Gestão Acadêmica em Angola" (46 caracteres) e descrição de 150 caracteres com a demonstração de 15 dias; palavras-chave (as pedidas, com e sem "Angola/angolano", mais "acadêmica", "gestão escolar" e "pagamento de propinas Angola"); canonical `/`; Open Graph (`pt_AO`); cartão do X; regras de indexação com `max-snippet` ilimitado. |
| `src/app/layout.tsx` | importação (linha 10), `metadata` (linhas 17–18) e `<html>` (linha 28) | `lang="en"` passa a `lang="pt-AO"`; `metadataBase` e `applicationName` adicionados (necessários para canonical e imagem de partilha com endereço absoluto). Título e descrição padrão das outras páginas não mudam. |
| `src/components/landing/LandingContent.tsx` | arquivo reescrito | Deixa de ser componente de navegador: é um componente de servidor. Seções: hero (linha 109, `h1` na 114), três cartões novos (linha 140), módulos e recursos (linha 163), "O que nos torna únicos" (linha 232, texto igual ao anterior), perguntas frequentes (linha 257), CTA de demonstração (linha 280), CTA fixo do telemóvel (linha 307) e rodapé (linha 311, agora com a morada). Removidos: bloco "Problemas resolvidos / Benefícios / Funcionalidades em destaque", grelha de funcionalidades por categoria, botão "A ver como… Trocar" e a troca de CTA por perfil. |
| `src/components/landing/LandingIcons.tsx` | linhas 104–141 | Cinco ícones novos no mesmo traço dos existentes: `ReceiptIcon`, `BusIcon`, `UsersIcon`, `BriefcaseIcon`, `MailIcon`. Os ícones antigos ficam como estavam. |
| `src/components/landing/LandingHeader.tsx` (**novo**) | — | Cabeçalho fixo com o menu do telemóvel (única parte da landing que precisa de estado). Links: Sobre, Módulos, Perguntas, Contacto; "Cadastrar instituição" agora aparece para todos. |
| `src/components/landing/Reveal.tsx` (**novo**) | — | Envolve blocos já renderizados no servidor e aplica a mesma animação de entrada (fade + subida, e a subida de 4 px ao passar o rato nos cartões). O texto continua no HTML inicial. |
| `src/components/landing/RedirecionarSeAutenticado.tsx` (**novo**) | — | Quem já tem `auth_token` segue para `/painel`, como antes. |
| `src/components/landing/LandingJsonLd.tsx` (**novo**) | — | Dados estruturados schema.org: `Organization`, `WebSite`, `SoftwareApplication` (lista de módulos) e `FAQPage` (as mesmas dez perguntas visíveis). |
| `src/data/landing.ts` (**novo**) | — | Todo o conteúdo da página: três destaques, sete módulos com recursos, os dois diferenciais (texto original), dez perguntas frequentes e o e-mail de pedido de demonstração (assunto e corpo já preenchidos). Sem preços. |
| `src/lib/site.ts` (**novo**) | — | Endereço público (`NEXT_PUBLIC_APP_URL`, com `https://spuri.ao` como reserva), e-mail, dias da demonstração, morada, fundador e lista de rotas privadas. |
| `src/app/robots.ts` (**novo**) | — | `robots.txt`: libera a página pública, bloqueia o painel e as telas de login/senha, autoriza explicitamente rastreadores de IAs (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, CCBot) e aponta o sitemap. |
| `src/app/sitemap.ts` (**novo**) | — | `sitemap.xml` com a página `/`. |
| `src/app/opengraph-image.tsx` (**novo**) | — | Imagem 1200×630 gerada no build, usada na pré-visualização de links (WhatsApp, LinkedIn, Facebook, X). |
| `public/llms.txt` (**novo**) | — | Resumo do Spuri em texto para rastreadores e assistentes de IA (o que é, para quem, módulos, demonstração, contacto). |
| `src/components/landing/LandingPageClient.tsx` | **apagado** | Portão de perfil e leitura de `localStorage`/`?perfil=`. |
| `src/components/landing/ProfileGate.tsx` | **apagado** | Tela "Antes de continuar, diga-nos quem é". |
| `src/data/landingProfiles.ts` | **apagado** | Conteúdo por perfil. O texto dos diferenciais foi para `src/data/landing.ts`. |

`TrilhaAnimation.tsx` não mudou. Nenhum arquivo é renomeado ou movido.

**O que a pessoa vê agora (igual para todos):** cabeçalho; título com a palavra-chave e parágrafo de definição; a animação da trilha; três cartões — "Contrate só os módulos de que a sua instituição precisa", "Sem servidores nem equipa de TI: funciona em qualquer computador ou telemóvel com internet" e "Propinas por Referência e MULTICAIXA Express, com reconciliação automática"; os sete módulos (Gestão Acadêmica, Finanças, Facturação, Serviços, Comunicação e Notificações, Comunidade, Labor Spurado), cada um com resumo e recursos; "O que nos torna únicos"; dez perguntas frequentes; cartão azul "Peça a sua demonstração gratuita de 15 dias" com o botão que abre o e-mail já preenchido (instituição, tipo, cidade, nº de estudantes, nome e cargo, telefone); rodapé. Visual, cores, cartões, tema escuro e animações seguem os da página anterior.

**Decisões tomadas (interpretações do pedido):**

- Os três cartões foram **mantidos e trocados** (item 1), e o "tudo abaixo da animação" do item 2 foi lido como "tudo abaixo desses cartões".
- Conteúdo dos módulos: os sete módulos e os recursos vêm literalmente do modelo de carta do Spuri (grafia dele: "acadêmica", "actividades", "facturação", "colectivo"). Marcações do próprio modelo: **Comunidade — Em breve**; **Cegid Primavera — Em desenvolvimento**. Labor Spurado, nota de crédito, multas, agendamento de SMS e recibo automático aparecem como disponíveis porque constam do modelo e dos planos de atualização; ainda não existem no código de `main`. Para marcar qualquer módulo ou recurso basta uma palavra em `src/data/landing.ts` (`estado: "em-breve"` ou `"em-desenvolvimento"`).
- Respostas das perguntas: honestas e comparáveis (por exemplo, "Como escolher um sistema de gestão acadêmica em Angola?" lista critérios e diz como o Spuri os cumpre, sem se declarar "o melhor"). A pergunta de preço responde sem valores.
- Quem já está autenticado vê a landing por uma fração de segundo antes de ir ao painel: era o preço de a página passar a vir pronta do servidor. Também saiu o "fade" da página inteira ao abrir (cada bloco continua a animar).
- Sem JavaScript, os blocos animados ficam visíveis (regra em `<noscript>`).

## Validação realizada

Ambiente: Node 22. As verificações abaixo foram feitas sobre um clone limpo de `main` @ `fc96078` com a pasta `rastreio-frontend/` copiada por cima.

**Baseline (`main` sem a mudança):** `npx tsc --noEmit` sem erros. `npx eslint .` com 6 problemas antigos, nenhum nos arquivos desta tarefa: 2 erros (`src/app/(full-width-pages)/verificar-email/[token]/page.tsx` linha 29, `src/components/calendar/Calendar.tsx` linha 102) e 4 avisos (`src/app/(painel)/estudantes/cadastrar/SelecaoContextoMassa.tsx` linhas 80 e 115; `src/layout/AppSidebar.tsx` linhas 187 e 189).

**Com a mudança:** `npx tsc --noEmit` sem erros; `npx eslint .` com saída **idêntica** à do baseline (comparada com `diff`), isto é, os mesmos 6 problemas antigos e nenhum novo.

**Servidor de desenvolvimento real + Chromium (Playwright), `http://localhost:3111/`:**

- HTML enviado pelo servidor (sem executar JavaScript): `lang="pt-AO"`, título de 46 caracteres, descrição de 150, um único `h1`, quatro `h2`, canonical e `og:url` presentes; todos os textos novos presentes (módulos, perguntas, CTA); nenhum texto antigo (portão de perfil, três cartões genéricos, "sempre à mão", "A ver como"). Um bloco JSON-LD com `Organization`, `WebSite`, `SoftwareApplication` e `FAQPage` (10 perguntas, JSON válido). Link `mailto:` com assunto e corpo preenchidos.
- Com JavaScript desligado: `h1` visível, opacidade dos blocos animados = 1, perguntas no HTML.
- Com cookie `auth_token`: a navegação passa por `/painel`.
- `/robots.txt`, `/sitemap.xml`, `/llms.txt` e `/opengraph-image` respondem 200 (a imagem é um PNG 1200×630, aberta e conferida).
- Capturas em desktop (1366 px), telemóvel (390 px, sem barra de rolagem horizontal) e tema escuro: layout, cartões, selos "Em breve"/"Em desenvolvimento" e CTA fixo do telemóvel corretos. Único aviso de consola: o do componente `Image` sobre a logo do cabeçalho, que já existia (mesmas propriedades da versão anterior).
- Os comandos Git da entrega foram executados de ponta a ponta num clone descartável de `main` @ `fc96078` com um remoto local: commit e push com sucesso, três arquivos removidos.

**Não validado / limitações do ambiente:** `next build` falha **só** porque o ambiente não alcança `fonts.googleapis.com` (fonte Outfit), não por erro de código; por isso a pré-geração estática no build e o tipo de cada rota na saída do build não foram vistos. Nas capturas a fonte aparece substituída (serifada) pela mesma razão. Posição real do site nas buscas e recomendações das IAs não é verificável aqui: depende de publicação, rastreamento e tempo.

## Como aplicar

1. **Confirme que a base não mudou.** Na raiz do repositório, sem alterações locais nos arquivos abaixo:

```bash
git fetch origin
git diff --stat fc96078 origin/main -- src/app src/components/landing src/data src/lib public
```

   Vazio = pode substituir. Se aparecer algum arquivo, ele mudou depois da base (`fc96078`): não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
3. **Apague** os três arquivos listados na tabela (o bloco de comandos Git da entrega já faz isso com `git rm`).
4. **Confirme** que `NEXT_PUBLIC_APP_URL` na Vercel é `https://spuri.ao` (sem barra no fim). O `.env` local pode continuar a apontar para outro endereço: só afeta o ambiente de desenvolvimento.
5. **Verifique** (abaixo).

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

`tsc` sem erros; `eslint` com exatamente os 6 problemas antigos e nenhum novo. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descartar essa alteração. Depois de publicar, abrir `/robots.txt`, `/sitemap.xml`, `/llms.txt` e ver o código-fonte de `/` (deve conter o texto da página e um bloco `application/ld+json`).

## Fora de escopo

- **Backend:** nada foi alterado (sem tarefa irmã).
- **Preços:** nenhum valor aparece na página (pedido explícito); as perguntas falam de preço sem números.
- **Ações fora do código que decidem muito do GEO** (as IAs só indicam quem já veem referenciado): registar o domínio no Google Search Console e no Bing Webmaster Tools e enviar o sitemap; página oficial da empresa no LinkedIn e perfis nas redes (depois acrescentar `sameAs` ao JSON-LD); inclusão em diretórios e listas de software educativo, avaliações de instituições clientes, artigos e menções na imprensa/redes do setor educativo; repetir o teste "o que sabe sobre o Spuri?" no Claude e no ChatGPT de tempos a tempos.
- **Outras páginas públicas** (`/login`, `/instituicoes/cadastrar`): não receberam metadados próprios; `/login` e telas de senha ficam fora do rastreio, `/instituicoes/cadastrar` continua rastreável mas fora do sitemap.
- **Telefone e redes sociais** não foram publicados nos dados estruturados (só e-mail, morada e fundador).
- **Fonte e demais itens do painel:** inalterados.

## Resultado

A landing virou uma página única, renderizada no servidor, com o conteúdo completo no HTML inicial, dados estruturados, perguntas frequentes, `robots.txt`, `sitemap.xml`, `llms.txt` e imagem de partilha, mantendo o visual e as animações anteriores. O portão de perfil e os dois arquivos de suporte foram removidos. Desvios: o fade de abertura da página inteira e o breve aparecimento da landing para utilizadores autenticados (ver "Decisões").

## Checklist

- [ ] Base conferida (`git diff --stat fc96078 origin/main` vazio)
- [ ] Pasta copiada por inteiro (4 alterados, 10 novos, 3 apagados)
- [ ] `npx tsc --noEmit` sem erros
- [ ] `npx eslint .` sem problemas novos
- [ ] `package.json`, `package-lock.json` e `yarn.lock` intactos
- [ ] `NEXT_PUBLIC_APP_URL` da Vercel = `https://spuri.ao`
