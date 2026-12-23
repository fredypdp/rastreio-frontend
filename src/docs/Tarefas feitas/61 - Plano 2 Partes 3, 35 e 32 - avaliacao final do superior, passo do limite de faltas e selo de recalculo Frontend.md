# (feito) Tarefa 61 — Plano 2, Partes 3, 35 e 32: avaliação final do superior, passo do limite de faltas e selo de recálculo (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `e2d4584` (Tarefa 60)
**Entrega:** arquivos completos na pasta `rastreio-frontend/`, com os mesmos caminhos. **Há 4 arquivos a apagar** (lista abaixo).
**Ordem de deploy:** publicar **junto** com a Tarefa 157 do `rastreio-backend`, **este primeiro**. Com o back antigo, os avisos e o passo opcional não aparecem e o filtro «Só recalculadas» da academia não filtra.

---

## Contexto

Telas das Partes 3, 35 e 32 do Plano 2. A primeira instituição real entra em janeiro de 2027.

## O que foi atualizado e onde

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `components/avaliacoes/SeloRecalculo.tsx`, `lib/recalculo.ts` (**novos**) | — | Selo único: antes, agora, motivo, exame anulado; filtro |
| `components/avaliacoes/AvaliacoesFinais{Academia,Admin,Estudante}.tsx` | tabelas | Selo e «Só recalculadas»; no estudante, avisos de resultado atualizado e «em atualização» |
| `components/avaliacoes/AvisoAvaliacaoFinal.tsx` (**novo**), `app/(painel)/layout.tsx` | — | Aviso persistente ao admin e à instituição superior |
| `app/(painel)/avaliacoes/guias-avaliacao-final/PageContent.tsx` | topo | Lista das instituições sem avaliação final |
| `app/(painel)/avaliacoes/guia-avaliacao-final/` (**nova página**) | — | Guia em página própria, só superior |
| `app/(painel)/avaliacoes/avaliacoes-finais/PageContent.tsx` | — | Sai o bloco do guia |
| `hooks/useAcademiaConfiguracaoStatus.ts`, `configuracoes/GuiaConfiguracoesSection.tsx` | `montarPassosDoGuia` | Sai o passo do guia; entra «Configurar o limite de faltas» (opcional), depois do ano letivo |
| `components/faltas/ConfiguracaoFaltas.tsx` | validação | Sem teto de 500 |
| `components/notas/NotasAcademia.tsx` | — | Sai a criação de categorias |
| `configuracoes/PageContent.tsx`, `AcademiaSection.tsx` | — | Saem as secções de regras e categorias |
| `lib/paginas.ts` | manifesto | Saem 2 páginas; entra a do guia (`soSuperior`) |
| `lib/api/*`, `types/api.ts` | — | Saem serviços e tipos da configuração; entram os novos |
| `app/(painel)/testes/PageContent.tsx` | texto | Descrição do superior |
| `CLAUDE.md` | — | Regras 16, 20 e 21 |
| Testes (`*.test.ts(x)`) | — | 3 arquivos novos e `paginas.test.ts` |

**Apagar** (em `src/app/(painel)/configuracoes/`):

```
AcademiaCategoriesSection.tsx
AvaliacaoFinalRulesSection.tsx
categorias-nota/page.tsx
regras-avaliacao-final/page.tsx
```

## Limites conhecidos

- Não existem telas de aprovações, de reprovações nem de avaliação para o professor; nada novo foi aberto. O encarregado usa a tela do estudante.
- Não há exportação de avaliações.
- As telas da academia e do administrador continuam a carregar só a primeira página (50) de avaliações; o filtro «Só recalculadas» da turma pede a lista completa, o do administrador filtra o que está carregado.

## Validação realizada

Node 22.

- Base `e2d4584`: `tsc` e `eslint` sem problemas, 146 testes em 28 arquivos.
- Com a mudança: `tsc` e `eslint` sem problemas, **154 testes em 31 arquivos**.
- `next build` passa numa cópia com a fonte do Google substituída; sem isso falha só por não aceder a `fonts.googleapis.com`.
- Regra desfeita → teste que caiu: passo opcional a bloquear (`Guia de Configuração`); selo sem resultado (`selo de recálculo`).
- **As telas não foram vistas num navegador.**

## Como aplicar

1. `git diff --stat e2d4584 HEAD` sobre os arquivos a substituir: vazio = pode substituir.
2. Copiar a pasta `rastreio-frontend/` para a raiz e apagar os 4 arquivos.

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
npm test
```

Se o `npm install` alterar o `yarn.lock` ou o `package-lock.json`, descartar essa alteração.

## Fora de escopo

- Mecanismo da primeira instituição (back-end, aguarda a guia).
- Paginação das telas de avaliações.

## Resultado

Telas das três Partes entregues.
