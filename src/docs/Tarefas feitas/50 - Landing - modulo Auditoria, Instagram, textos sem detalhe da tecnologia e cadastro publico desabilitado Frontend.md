# (feito) Tarefa 50 — Landing: módulo Auditoria, Instagram, textos sem detalhe da tecnologia e cadastro público desabilitado (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `01c772f` (Tarefa 49). `git fetch` feito antes de entregar: `origin/main` continuava em `01c772f`.
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório; **2 arquivos a apagar** (lista abaixo)
**Ordem de deploy:** **qualquer ordem.** Nenhuma dependência do `rastreio-backend`: o contrato da API não muda (a Tarefa 146 do `rastreio-backend` é independente). A rota pública de cadastro de academia do backend continua aberta, por decisão.

---

## Contexto

Pedido em cinco partes: (1) o que falta da Parte 2B (é do backend: Tarefa 146 do `rastreio-backend`; aqui não há mudança); (2) referenciar o Instagram `@spuri.ao` na landing; (3) adicionar o módulo **Auditoria** depois de "Comunicação e Notificações", **remover** a seção "Porquê o Spuri — O que nos torna únicos" e fazê-la virar uma pergunta do FAQ; (4) **nada** da tecnologia de proteção e auditoria pode aparecer no front-end além de uma explicação superficial: há tecnologia criptográfica que protege contra invasões e, se algo for alterado, o registo volta à versão original e verdadeira; (5) retirar do front-end o acesso à rota pública de cadastro de instituição (a adesão passa a ser só pelo pedido de demonstração por e-mail).

O post do Instagram sobre o módulo de Auditoria (6 quadros) serviu de base ao texto do módulo, **só na versão superficial**: o post fala em "cadeia de verificação" e em reconstruir "a partir do histórico verificado"; esses detalhes não foram para a landing.

## Decisões de design

- **Auditoria é módulo "incluído":** é vendido como módulo, mas vem em todas as instituições, sem custo (decisão sua). O card ganha o selo "Incluído" (novo campo opcional `incluido` em `ModuloLanding`), os textos dizem que não é cobrado à parte, e a frase da seção ficou "Cada instituição contrata os módulos de que precisa; a Auditoria vem incluída em todas". O módulo **não** está no catálogo de módulos do backend, por isso não tem preço nem botão.
- **"Porquê o Spuri" vira uma pergunta do FAQ**, no lugar da seção `diferenciais` (removida junto com o seu ícone e o seu código). A resposta junta as duas ideias antigas em prosa: ecossistema interligado e segurança dos registos. A frase antiga sobre um "diretório público de instituições" **não foi levada**: não existe tela alguma que o implemente.
- **A mensagem de restauração não promete automatismo:** "se alguém conseguir alterar um dado, a alteração é identificada e o registo volta à sua versão original e verdadeira". No backend, repor a versão original é um procedimento (reconstrução feita por um administrador do Spuri).
- **Regra permanente (nova regra 12 do `CLAUDE.md` do front-end):** o JavaScript do front-end é público, concorrentes incluídos. Proibido descrever **como** a proteção funciona (cadeia, encadeamento, hash, ledger, eventos, imutabilidade, verificação periódica, reconstrução a partir de registos). Há um comando de varredura no `CLAUDE.md`.
- **Cadastro público desabilitado, não apagado por inteiro:** saem a página e o componente; ficam `academiaPublicaService` (sem uso) e a prop `showSenhaField` do formulário, com comentário, para o caso de a adesão pública voltar. A entrada em `ROUTE_PERMISSIONS` saiu: sem ela, um visitante em `/instituicoes/cadastrar` é mandado para `/` (e a rota nem existe mais).
- **Botão do cabeçalho:** "Cadastrar instituição" virou **"Pedir demonstração"** (rola até `#demonstracao`), no cabeçalho, no menu móvel e no rodapé; o canal que resta é o e-mail.

## O que foi atualizado e onde

**16 arquivos alterados + 1 novo (este documento) e 2 apagados.**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/lib/site.ts` | `INSTAGRAM_HANDLE`, `INSTAGRAM_URL` (linhas 26 e 27) | Constantes do Instagram `@spuri.ao`. |
| `src/data/landing.ts` | cabeçalho (11) | Regra: nada de detalhe técnico da proteção. |
| | `ModuloId` (54), `ModuloLanding.incluido` (70) | Novo módulo `auditoria`; campo opcional `incluido`. |
| | módulo `auditoria` (138) | Card depois de "Comunicação e Notificações", com `incluido: true`. |
| | pergunta "Porquê escolher o Spuri?" (186) | Substitui a seção `diferenciais` (removida). |
| | pergunta "O Spuri protege os registos acadêmicos?" (230) | Reescrita sem detalhe técnico. |
| | pergunta sobre os módulos (211) | Inclui a Auditoria. |
| `src/components/landing/LandingContent.tsx` | `auditoria: ShieldCheckIcon` (47) | Ícone do módulo. |
| | texto do herói (120) | "camada de segurança que protege os registos…", sem "auditoria e rastreabilidade". |
| | seção de módulos (165, 166, 189) | "Oito módulos…", frase da Auditoria incluída e selo "Incluído". |
| | seção "Diferenciais" | **Removida**, com o seu ícone e a sua constante. |
| | rodapé (31, 302, 316) | Link do Instagram; "Cadastrar instituição" trocado por "Demonstração". |
| `src/components/landing/LandingHeader.tsx` | linhas 42 e 75 | "Cadastrar instituição" → "Pedir demonstração" (`#demonstracao`). |
| `src/components/landing/LandingIcons.tsx` | `InstagramIcon` (127) | Novo ícone; saíram `LinkGlobeIcon` e `LockChainIcon` (sem uso). |
| `src/components/landing/LandingJsonLd.tsx` | `sameAs` (23) | Perfil do Instagram. |
| `public/llms.txt` | módulos (20), contacto (32) | Módulo Auditoria (texto superficial) e Instagram. |
| `src/lib/route-guards.ts` | `ROUTE_PERMISSIONS` | Removida a entrada `/instituicoes/cadastrar`. |
| `src/components/academia/AcademiaCadastroForm.tsx` | comentário (9) | Documenta que o cadastro público está desabilitado. |
| `src/lib/api/services.ts` | `academiaPublicaService` (487) | Comentário "sem página que o use". Removido `eventSourcingService` (código morto: rota de verificação de integridade e de eventos, sem nenhum uso). |
| `src/lib/api/index.ts`, `src/types/api.ts` | exports e tipos | Removidos os tipos mortos `Evento` (com `ledger_hash` e `previous_hash`), `EventoAuditoriaResponse`, `EventosEstudanteResponse` e `VerificarIntegridadeResponse`. |
| `src/components/paineis/MateriaPainel.tsx` (132), `TurmasPainel.tsx` (191) | texto da exclusão | "O histórico é preservado." (sem "no ledger"). |
| `src/app/(painel)/configuracoes/AdminSection.tsx` | 411, 868, 935 | Três textos trocaram "ledger de eventos", "eventos do ledger" e "trunca e reprocessa" por termos neutros ("registos originais"). |
| `CLAUDE.md` | regras 12 e 13 (45, 46); varredura (64) | Regra 12 (nada da tecnologia de proteção no front); regra 13 (cadastro público desabilitado); comando de varredura. |

**Arquivos a apagar (copiar a pasta por cima não os remove):**

```
src/app/(full-width-pages)/(auth)/instituicoes/cadastrar/InstituicaoCadastroPublico.tsx
src/app/(full-width-pages)/(auth)/instituicoes/cadastrar/page.tsx
```

Nenhum arquivo é renomeado ou movido.

## Validação realizada

**Ambiente:** Node 22.23, dependências por `npm ci`.

| Verificação | Antes (`main` @ `01c772f`) | Depois |
| --- | --- | --- |
| `npx tsc --noEmit` | sem erros | sem erros |
| `npx eslint .` | 6 problemas (os da Tarefa 49) | **os mesmos 6**, nenhum em arquivo tocado |
| Varredura de termos (`ledger`, `hash`, `cadeia de`, `imutab`, `blockchain`, `event sourcing`, `verificar-integridade`) em `src/` e `public/` | vários | **só** as mensagens superficiais sobre "tecnologia criptográfica" na landing e no `llms.txt` |
| Guard de rota, executado com o código real (`tsx`) | `/instituicoes/cadastrar` era pública | visitante → `{allowed:false, redirectTo:"/"}`; `getRouteInfo` → `null`; `/login` continua permitido |

**`next build`:** **não terminou** no ambiente (ficou mais de 6 minutos parado, provavelmente a busca das fontes do Google, a mesma limitação das tarefas anteriores); foi interrompido. **Nenhuma tela foi aberta num navegador.**

## Como aplicar

1. **Confirme que a base não mudou:** `git fetch origin && git diff --stat 01c772f origin/main` (vazio = pode substituir).
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório e **apague** os 2 arquivos listados acima (o bloco de comandos git entregue já faz isso com `git rm`).
3. **Verifique** (abaixo) e faça o commit/push com o bloco entregue.

## Verificação

```bash
npx tsc --noEmit
npx eslint .
grep -rniE "ledger|event.?sourc|hash|cadeia de|imutab|blockchain|append.only|verificar-integridade" src public --include=*.ts --include=*.tsx --include=*.txt | grep -v "^src/docs"
```

Esperado: `tsc` sem erros; `eslint` com os 6 problemas antigos (`verificar-email/[token]/page.tsx`, `Calendar.tsx`, `AppSidebar.tsx`, `SelecaoContextoMassa.tsx`); a varredura só mostra a mensagem superficial sobre "tecnologia criptográfica" (`data/landing.ts`, `public/llms.txt`). Depois abra `/` e confira: módulo Auditoria com o selo "Incluído", sem a seção "Porquê o Spuri", a pergunta no FAQ, o Instagram no rodapé e `/instituicoes/cadastrar` devolvendo 404.

## Fora de escopo

- **Backend:** a rota pública de cadastro de academia segue aberta (decisão); a 2B-5 é a Tarefa 146 do `rastreio-backend`.
- Os **caminhos** das rotas de administração no JavaScript (como a reconstrução de projeções) continuam: o front-end precisa deles para funcionar. Só os textos foram neutralizados.
- Imagem Open Graph, `sitemap` e metadados: sem mudança.
- Decidir se o módulo Auditoria deve existir no catálogo do backend (hoje só existe na landing).
- Um framework de testes para o front-end.

## Checklist

- [x] Base conferida (`origin/main` = `01c772f`)
- [x] Arquivos copiados (16 alterados, 1 novo) e 2 apagados
- [x] `tsc` sem erros; `eslint` sem novos problemas
- [x] Varredura de termos limpa
- [ ] `next build` e conferência visual: não feitos no ambiente de validação; faça no seu

## Resultado

A landing ganhou o módulo Auditoria (incluído em todas as instituições, texto superficial), a pergunta "Porquê escolher o Spuri?" no FAQ no lugar da seção de diferenciais, e o Instagram `@spuri.ao` no rodapé, no JSON-LD e no `llms.txt`. Todo texto que expunha a tecnologia de proteção foi reescrito ou removido, e a regra ficou no `CLAUDE.md`. O cadastro público de instituição está desabilitado no front-end (a página saiu, a rota deixou de ser pública, os links viraram "Pedir demonstração"). Desvio: removi também o serviço e os tipos mortos de verificação de integridade, que expunham a existência dessa rota.
