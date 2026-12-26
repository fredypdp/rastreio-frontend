# (feito) Tarefa 66 — Troca de contato confirmada, telefone verificado e recuperação por SMS (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `a0d4560`
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/` (um zip para as Tarefas 65 e 66)
**Ordem de deploy:** logo depois da Tarefa 161 do back-end.

---

## Contexto

Parte 22 do Plano 1 (Tarefa 161 do back-end).

## O que foi atualizado e onde

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/components/user-profile/ContatoComConfirmacao.tsx` | `ContatoComConfirmacao` (linha 18) | **novo**: etapa do código quando o servidor responde 202 |
| `src/components/user-profile/VerificacaoTelefoneCard.tsx` | `VerificacaoTelefoneCard` (linha 16) | **novo** |
| `src/components/auth/RecuperarSenhaPorSms.tsx` | `RecuperarSenhaPorSms` (linha 16) | **novo** |
| `src/app/(full-width-pages)/(auth)/esqueci-senha/PageContent.tsx` | `EsqueciSenha` (linha 57) | escolha entre e-mail e SMS |
| `src/app/(painel)/configuracoes/personalizar/PageContent.tsx` | `ContatoSection` (linha 208) | usa os componentes novos |
| `src/components/user-profile/ContaPessoaCard.tsx` | `ContaPessoaCard` (linha 58) | idem |
| `src/lib/api/services.ts` | `perfilService e recuperacaoSmsService` (linha 619) | rotas novas |

## Validação realizada

Base `a0d4560`, num clone novo com os arquivos copiados por cima: `npx tsc --noEmit` sem erros; `npx eslint .` sem problemas; `npx vitest run` 34 arquivos e 171 testes ok. `next build` falha no sandbox só por não alcançar `fonts.googleapis.com`; com a fonte substituída temporariamente, compila. **A parte visual não foi vista num navegador** e não há testes novos de componente.

## Como aplicar

1. `git fetch origin && git diff --stat a0d4560 origin/main` (vazio = pode copiar).
2. Copie o conteúdo de `rastreio-frontend/` para a raiz.
3. `npx tsc --noEmit && npx eslint . && npx vitest run && npm run build`.

## Fora de escopo

- Recuperação por SMS para administradores (o back-end não permite).
- Login suspeito e SMS do 2FA.

## Resultado

Implementado e validado como descrito acima; falta o utilizador aplicar, fazer o deploy e conferir o envio real.
