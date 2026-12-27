# (feito) Tarefa 68 — Plano 2, Partes 39, 41, 46 e 47 (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `af80586`
**Entrega:** arquivos completos na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** depende da Tarefa 163 do `rastreio-backend` (API 14.0.0); publicar os dois juntos, o backend primeiro.

---

## Contexto

O limite de estudantes passa a definir-se só na Gestão Acadêmica, sem a qual os outros módulos não se contratam; a Facturação passa a cobrar por estudante; o perfil do secretário mostrava chaves internas.

## O que foi atualizado e onde

| Arquivo | O que mudou |
| --- | --- |
| `src/components/paineis/ModuloAssinaturaPainel.tsx` | Campo de limite só na Gestão; limite herdado; aviso e botões desabilitados sem Gestão; diferença detalhada antes de pagar; sai o preço fixo |
| `src/components/paineis/ExcedenteCompraPainel.tsx` e `assinatura/AssinaturaExcedentePainel.tsx` | Linhas com estudantes a cobrar; aumento de 0 Kz sem pagamento |
| `src/components/paineis/PagamentosManuaisPainel.tsx` | Sem limite nos complementares; aviso sem Gestão; diferenças na confirmação; marca «Ativado sem Gestão Acadêmica» |
| `src/components/paineis/LinhasDeCobranca.tsx` (**novo**) | Tabela de uma linha por módulo |
| `src/components/paineis/MinhaAssinaturaPainel.tsx` e `assinatura/RegrasDeCobrancaPainel.tsx` | Aviso nos cartões e texto das regras de cobrança |
| `src/components/user-profile/ContaPessoaCard.tsx` | Nomes das permissões por grupo; estado e tipo legíveis |
| `src/app/(painel)/secretarios/PageContent.tsx` | A dica já não cai na chave |
| `src/types/api.ts`, `src/types/modulos.ts`, `src/lib/api/modulos-service.ts` | Contrato 14.0.0 |
| testes (`ContaPessoaCard`, `LimiteDaGestao`, `PagamentosManuaisPainel` **novos**; 1 ajustado) e `CLAUDE.md` | — |

## Validação realizada

- `npx vitest run`: 38 arquivos, 183 testes, todos passam.
- `npx tsc --noEmit` limpo; `npx eslint` limpo nos arquivos alterados.
- `npm run build`: passa com a fonte do Google substituída por um stub **só durante o build** (sem rede para o Google Fonts); `layout.tsx` foi reposto.
- **Não verificado:** revisão visual em navegador e fluxo ponta a ponta contra o backend real.

## Como aplicar

1. `git fetch origin && git diff --stat af80586 origin/main` (vazio = pode copiar).
2. Copiar a pasta `rastreio-frontend/` por cima da raiz.
3. `npx tsc --noEmit && npx vitest run`.

## Resultado

Implementado e validado como acima.
