# (feito) Tarefa 69 — Partes 23 e 24 do Plano 1: cota e pacotes de SMS (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Depende de:** Tarefa 164 do `rastreio-backend` (API 15.0.0)
**Gerado sobre:** `main` @ `3a8e29d`
**Ordem de deploy:** primeiro o back-end

---

## Contexto

Os pacotes de SMS passam a vender-se (academia) e o Spuri passa a ter cota própria. Notas e faltas deixam de ter SMS.

## O que foi atualizado e onde

| Arquivo | O que mudou |
| --- | --- |
| `src/components/comunicacao/CotaSms.tsx` (**novo**) | Saldo, avisos e extrato |
| `src/components/comunicacao/CotaDoSpuri.tsx` (**novo**) | Registo de pacote do Spuri em subtela, com código por e-mail |
| `src/app/(painel)/comunicacao/PageContent.tsx` | Aba "Cota de SMS" (FPP); área da academia com cota, configuração e histórico; sai o aviso de "indisponível no período de testes" |
| `src/components/paineis/ModuloAssinaturaPainel.tsx` | Comprar pacote; aviso sem Gestão Acadêmica |
| `src/components/paineis/PagamentosManuaisPainel.tsx` | Atribuir pacote pago por fora |
| `src/components/comunicacao/ConfiguracaoNotificacoes.tsx` | Texto sobre notas e faltas só por e-mail |
| `src/components/paineis/modulosShared.tsx`, `modulosPagamento.tsx`, `assinatura/RegrasDeCobrancaPainel.tsx` | SMS disponíveis, tipos e texto de cobrança |
| `src/lib/api/modulos-service.ts`, `src/types/modulos.ts` | `cotaSmsService` e tipos |
| `src/components/paineis/assinatura/PacotesSms.test.tsx` (**novo**) | Compra bloqueada sem Gestão; envia o pacote como plano |
| `CLAUDE.md` | Regra 32 |

## Validação realizada

```
npx tsc --noEmit            -> sem erros
npx eslint <ficheiros>      -> sem problemas
npx vitest run              -> 39 ficheiros, 185 testes, todos passam
npx next build              -> falha só por fonts.googleapis.com (rede do ambiente);
                               sem essa fonte, compila com sucesso
```

As telas **não** foram vistas num navegador.

## Fora de escopo

Envio manual de SMS pela academia (Parte 26).

## Resultado

Academia compra e acompanha pacotes; FPP regista e acompanha a cota do Spuri.
