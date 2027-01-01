# (feito) Tarefa 74 — Página de ativação de conta (Plano 2, Parte 48) (front-end)

**Estado:** feito
**Depende de:** Tarefa 169 do `rastreio-backend` (rota `POST /ativar-conta`, migration 172)
**Gerado sobre:** `main` @ `e70198e`
**Ordem de deploy:** antes ou junto com o back-end: o link dos e-mails aponta para `/ativar-conta`.

## Contexto

O back-end deixou de enviar senha por e-mail: envia um link para a pessoa definir a senha.

## O que foi atualizado e onde

| Arquivo | O que mudou |
| --- | --- |
| `src/app/(full-width-pages)/ativar-conta/{page,PageContent,PageContent.test}.tsx` (**novos**) | página pública: lê a chave depois do `#`, tira-a do endereço, só define a senha; fora dos buscadores e sem `Referer` |
| `src/lib/paginas.ts` | entrada pública `/ativar-conta` |
| `src/lib/api/services.ts` | `ativacaoService.ativar` |
| `src/lib/contas/reenvio-credenciais.ts` | por e-mail o texto fala em link; por SMS continua a senha temporária |
| `src/components/common/CredenciaisEnvioAviso.tsx`, `src/components/contas/AvisoCredenciaisConta.tsx` (e teste) | idem |
| telas de administradores, instituições, secretários e professores | textos deixam de prometer senha por e-mail |
| `CLAUDE.md` | regra 38 e ajuste da regra 24 |

## Validação

`npx tsc --noEmit` e `npx eslint .` sem erros; `npm test`: 225 testes a passar (3 novos). `next build` não executado (regra do `CLAUDE.md`). Nada visto em navegador. A varredura da regra 12 só encontra `window.location.hash`/`hashchange` (nome da API do navegador, não é texto visível).

## Fora de escopo

Parte 49 (a conta da instituição continua a entrar como antes); a troca obrigatória da senha temporária por SMS.
