# (feito) Tarefa 65 — Tela de SMS por evento da academia (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `a0d4560`
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/` (um zip para as Tarefas 65 e 66)
**Ordem de deploy:** depois da Tarefa 160 do back-end.

---

## Contexto

Parte 21 do Plano 1 (Tarefa 160 do back-end). A academia escolhe o que é avisado por SMS. **A tela só aparece com o módulo Comunicação `ativo`, que hoje ninguém tem** (depende da cota de SMS, Parte 23).

## O que foi atualizado e onde

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/components/comunicacao/ConfiguracaoNotificacoes.tsx` | `ConfiguracaoNotificacoes` (linha 19) | **novo**: liga/desliga, destinatário, modo e limites, só com `SearchableSelect` |
| `src/app/(painel)/comunicacao/PageContent.tsx` | `ComunicacaoPageContent` (linha 626) | mostra a tela à conta da academia; estados novos no histórico do administrador |
| `src/lib/api/services.ts` | `notificacoesService` (linha 641) | **novo** |
| `src/types/api.ts` | `tipos` (linha 2755) | tipos do contrato e estados novos |
| `src/lib/api/index.ts` | `exports` (linha 18) | exporta os serviços |
| `CLAUDE.md` | `regra 32` (linha 72) | nova regra |

## Validação realizada

Base `a0d4560`, num clone novo com os arquivos copiados por cima: `npx tsc --noEmit` sem erros; `npx eslint .` sem problemas; `npx vitest run` 34 arquivos e 171 testes ok. `next build` falha no sandbox só por não alcançar `fonts.googleapis.com`; com a fonte substituída temporariamente, compila. **A parte visual não foi vista num navegador** e não há testes novos de componente.

## Como aplicar

1. `git fetch origin && git diff --stat a0d4560 origin/main` (vazio = pode copiar).
2. Copie o conteúdo de `rastreio-frontend/` para a raiz.
3. `npx tsc --noEmit && npx eslint . && npx vitest run && npm run build`.

## Fora de escopo

- Os `<select>` nativos que já existiam na página Comunicação do administrador (contrariam a regra do seletor único) não foram mexidos.
- Cota e recarga de SMS (Parte 23).

## Resultado

Implementado e validado como descrito acima; falta o utilizador aplicar, fazer o deploy e conferir o envio real.
