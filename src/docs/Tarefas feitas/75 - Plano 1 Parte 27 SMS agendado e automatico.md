# (feito) Tarefa 75 — SMS agendado e automático (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `91532d0`
**Ordem de deploy:** depois da Tarefa 170 do `rastreio-backend`

## O que foi atualizado e onde

| Arquivo | O que mudou |
| --- | --- |
| `components/comunicacao/EnvioDeSms.tsx` | «Agora» ou «Agendar», e alteração de um agendamento |
| `components/comunicacao/FiltrosDeDestinatarios.tsx` (**novo**) | Filtros de público, tirados do envio manual |
| `components/comunicacao/{SmsAgendados,RegrasAutomaticas}.tsx` (**novos**) | Listas, formulários em subtela, histórico |
| `app/(painel)/comunicacao/PageContent.tsx` | Secções da instituição e aba «Automáticas» do `fpp` |
| `lib/api/modulos-service.ts`, `types/modulos.ts`, `lib/comunicacao/envios-marcados.ts` | Serviços, tipos, datas de Luanda |
| Testes (`RegrasAutomaticas.test.tsx`, `EnvioDeSms.test.tsx`), `CLAUDE.md` | Cobertura e regra 39 |

## Validação realizada

`tsc --noEmit` e `eslint .` sem erros; `npm test` com 49 ficheiros e 231 testes a passar (numa corrida anterior, `AssinaturaPaginas.test.tsx` deixou um erro de *teardown* do `@iconify/react`, que não se repetiu). `next build` não executado (sem Google Fonts no ambiente). As telas não foram vistas num navegador.
