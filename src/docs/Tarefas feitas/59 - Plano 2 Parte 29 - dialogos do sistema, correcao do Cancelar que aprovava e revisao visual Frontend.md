# (feito) Tarefa 59 — Diálogos do sistema, correção do «Cancelar» que aprovava e revisão visual (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `584d003` (Tarefa 57: termos Disciplina/Cadeira)
**Junção com a Tarefa 57 (termos):** o `main` avançou durante o trabalho e a Tarefa 57 usa os mesmos números que eu tinha reservado, por isso renumerei as minhas (58 e 59; back-end 155). Os conflitos (`CLAUDE.md`, `lib/paginas.ts`, `professores/PageContent.tsx`, `AvaliacaoFinalRulesSection.tsx`) foram resolvidos mantendo **os dois lados**; tudo foi reverificado depois (`tsc`, `eslint`, 132 testes).
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório (o mesmo pacote da Tarefa 58). **Nenhum arquivo a apagar, mover ou renomear.**
**Ordem de deploy:** **só front-end, sem dependência do back-end.** **Publicar com urgência:** corrige um erro que já está no `main`.

---

## Contexto

Parte 29 do Plano de Atualizações 2 (o que faltava) e primeira entrega da **Parte 33**. Em `/solicitacoes`, ao **aprovar** uma interrupção, desvinculação ou revinculação, a observação era pedida com `window.prompt`; carregar em **"Cancelar" aprovava o pedido na mesma**. Reproduzi-o na página original do `main` (com o `prompt` a devolver `null`, `aprovarDesvinculacao` é chamado uma vez) e confirmei a correção no navegador contra o servidor real. Ao procurar o mesmo padrão, o levantamento do plano (5 usos de `window.confirm`) estava curto: havia **14 `confirm`, 4 `prompt` e 4 `alert`**.

## Decisões de design

- **Cancelar, Voltar, Esc e clicar fora nunca executam a ação.** Só o botão que nomeia a ação responde "sim".
- **Confirmação e aviso sem campo:** `useConfirmacao()` (modal, regra 17: modal só sem campo). **Texto (motivo, observação, nome novo):** `<SubtelaDeTexto>`, numa subtela.
- **Aprovar NIF** passou a pedir confirmação (aplica o novo NIF na hora; antes não havia).
- **"Cancelar pedido de módulo" continua ativo** (decisão do plano): é o pedido da própria academia; o servidor recusa pedido pago ou em pagamento (409, coberto por testes) e o ecrã já confirma e trata o 409.
- **Teste-guarda:** nenhum arquivo do `src` pode voltar a chamar `alert`, `confirm` ou `prompt`.

## O que foi atualizado e onde

**15 arquivos alterados + 6 novos** (mais o `CLAUDE.md`, comum à Tarefa 58).

| Arquivo | O que mudou |
|---|---|
| `src/hooks/useConfirmacao.tsx` (novo) | `confirmar({ titulo, mensagem, confirmar, perigo })`, `avisar(...)` e o `dialogo` a renderizar; qualquer saída sem o botão de confirmar responde "não" |
| `src/components/common/SubtelaDeTexto.tsx` (novo) | Subtela com um campo de texto (obrigatório ou opcional), "Cancelar" e o botão da ação |
| `src/app/(painel)/solicitacoes/PageContent.tsx` | `window.prompt` fora: aprovar (observação opcional) e reprovar (motivo obrigatório) abrem a subtela, para os pedidos de situação e para a edição de dados |
| `src/app/(painel)/solicitacoes-nif/PageContent.tsx` | Aprovar pede confirmação; reprovar pede o motivo numa subtela |
| `academias`, `administradores`, `estudantes`, `professores`, `secretarios` (`PageContent.tsx`), `configuracoes/AvaliacaoFinalRulesSection.tsx` | `confirm` e `alert` pelo diálogo do sistema |
| `components/paineis/`: `TransportePainel`, `AtividadesPainel`, `AtividadeFormPainel`, `MinhasInscricoesServicoExtraPainel`, `FacturacaoPainel` | `confirm` pelo diálogo; renomear turma (`prompt`) pela subtela |
| Testes: `solicitacoes/PageContent.test.tsx`, `lib/sem-dialogos-nativos.test.ts`, `hooks/useConfirmacao.test.tsx`, `components/paineis/assinatura/AssinaturaPaginas.test.tsx` (novos); `professores` e `secretarios` (`PageContent.test.tsx`, adaptados ao diálogo) | Ver "Validação" |
| `CLAUDE.md` | Regra **26** (nada de caixas nativas; a 25 é a dos termos, da Tarefa 57) |

## Validação realizada

```
$ npx tsc --noEmit            -> exit 0
$ npx eslint .                -> exit 0
$ npm test                    -> Test Files 26 passed (26) · Tests 132 passed (132)
$ next build                  -> exit 0   (fonte do Google trocada só para compilar; ver a Tarefa 58)
```

- **O erro, reproduzido e corrigido:** teste temporário sobre a página original do `main` (`prompt` devolvendo `null`) → `chamadas a aprovarDesvinculacao: 1`. Com a correção: cancelar deixa `aprovarDesvinculacao` com **0 chamadas**.
- **Teste permanente por mutação:** `solicitacoes/PageContent.test.tsx` falha (2 de 3) se o "Cancelar" da subtela voltar a decidir; reposto, passa (3 de 3).
- **Contra o servidor real (PostgreSQL), no navegador:** criei administrador, duas academias (superior e escola, com demonstração), um estudante e um pedido de desvinculação pela API. Aprovar e **Cancelar** → o pedido continua `pendente` (consulta à base). Aprovar e confirmar → `aprovada`. Nenhum diálogo nativo foi aberto (o roteiro registaria qualquer um; não houve).
- **Páginas de assinatura (novos testes):** cartões como links para `/assinatura/<módulo>`; as quatro subtelas; demonstração só quando o servidor a oferece; título "Assinatura — Módulo de {nome}"; módulo inexistente não consulta o servidor.
- **Revisão visual:** a academia **superior** (painel, assinatura, subtelas, página do módulo, solicitações, provedor) em claro, escuro e celular, mais a escola na subtela de motivo, a barra recolhida, em hover e a gaveta do celular. Rolagem horizontal e erros de rede e de consola medidos em cada página: nenhum. **Vi à mão** painel, assinatura, página do módulo, subtela de motivo e o assistente do provedor; as outras subtelas de assinatura, estudantes e turmas foram capturadas e medidas, mas não as examinei uma a uma. **Não capturei** as páginas do administrador nem do estudante (a barra deles está coberta por testes). Não encontrei nada para corrigir.
- **Não capturei o diálogo de confirmação no sistema real** (não cheguei ao botão "Ativar" do administrador num cenário reproduzível); ele está coberto por testes automáticos (Cancelar, Esc e confirmar).

## Falha antiga que não é desta tarefa

`next build` não descarrega a fonte do Google no sandbox (ver a Tarefa 58); no seu ambiente não se aplica.

## Como aplicar

1. **Confirme a base:** `git fetch origin && git diff --stat 584d003 origin/main`. Vazio = pode substituir.
2. **Copie** a pasta `rastreio-frontend/` por cima da raiz (nada a apagar).
3. **Verifique** (abaixo).

## Verificação

```bash
npx tsc --noEmit && npx eslint . && npm test && npm run build
grep -rnE "window\.(confirm|prompt|alert)" src --include=*.ts --include=*.tsx | grep -v test
```

Esperado: tudo passa e o `grep` não devolve nada. À mão: em `/solicitacoes`, "Aprovar" → "Cancelar" deixa o pedido pendente.

## Fora de escopo

- **O resto da Parte 33:** o bloqueio dos pedidos de interrupção, desvinculação e revinculação, os novos nomes e os textos do perfil e da conta desvinculada. Nesta tarefa essas ações **continuam ativas**.
- Os botões de anular e cancelar cobrança (já desabilitados na Tarefa 53) e as regras novas deles (Parte 28).
- Regra de "cancelar pedido de módulo" no servidor: não muda.

## Resultado

Publicada no `main` no commit `81c62f9` (2026-12-22), junto com a Tarefa 58. Desvios: renumerada de 58 para 59; a regra do `CLAUDE.md` é a **26**, porque a 25 já era a dos termos (Tarefa 57).

## Checklist

- [x] ✅ Erro do "Cancelar" que aprovava: reproduzido, corrigido, com teste permanente provado por mutação
- [x] ✅ 14 `confirm`, 4 `prompt` e 4 `alert` trocados; teste-guarda
- [x] ✅ Aprovar NIF com confirmação
- [x] ✅ Testes das páginas de assinatura
- [x] ✅ Teste contra o servidor real e revisão visual (claro, escuro, celular)
- [x] ✅ `tsc`, `eslint`, 132 testes e `build`
