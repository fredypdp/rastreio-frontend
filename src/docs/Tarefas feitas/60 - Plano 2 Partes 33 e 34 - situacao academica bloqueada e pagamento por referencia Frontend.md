# (feito) Tarefa 60 — Plano 2, Partes 33 e 34: situação acadêmica bloqueada e pagamento por referência (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `81c62f9` (Tarefas 58 e 59)
**Entrega:** arquivos completos na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório. Nenhum arquivo a apagar, mover ou renomear.
**Ordem de deploy:** **depois** da Tarefa 156 do `rastreio-backend` (API 8.3.0).

---

## Contexto

- **Parte 33:** o «Cancelar» que aprovava já estava corrigido pela Tarefa 59. Faltavam o bloqueio, os nomes completos e os textos.
- **Parte 34:** a tela só reconhecia os campos do PayPay (a AppyPay aparecia em JSON cru) e a referência não se revia depois de fechar.
- **Grafia:** «acadêmico/a».

## Decisões de design

- Constante própria `ACOES_DE_SITUACAO_ACADEMICA_ATIVAS`, separada das cobranças; as funções que enviam também a conferem.
- Mantida a `SubtelaDeTexto` da Tarefa 59 na confirmação; o título passa a dizer a ação.
- Um só componente, `ReferenciaPagamento`, para propina, serviço extra, módulo e histórico.
- No detalhe com referência a pagar, o campo «Referência PayPay/AppyPay» passa a «Identificador no provedor», para ninguém pagar o número errado.
- O bloqueio é só na tela: **o back-end não muda** e continua a aceitar os pedidos pela API.
- Enquanto durar: o estudante vinculado não consegue apagar a conta e a conta desvinculada não consegue pedir revinculação.

## O que foi atualizado e onde

**58 arquivos alterados + 3 novos**, mais este documento.

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `lib/regras-em-revisao.ts` | linha 24 | Constante e aviso; comentário passa a citar a Parte 28 |
| `lib/situacao-academica.ts` (**novo**) | — | Nomes das três ações |
| `components/paineis/AvisoRegrasEmRevisao.tsx` | prop `mensagem` | Aviso reutilizável |
| `app/(painel)/solicitacoes/PageContent.tsx` | 236, 268, 280, 348, 376, 443 | Travas, aviso, botões sem clique, nomes |
| `app/(painel)/perfil/PageContent.tsx` | 113 | Zona de Perigo |
| `components/estudante/AvisoContaDesvinculada.tsx` | 21 | Faixa da conta desvinculada |
| `components/paineis/financeiroShared.tsx` | `formatarValidadeReferencia` (324), `ReferenciaPagamento` (340), detalhe (1122) | Entidade, referência, valor, validade, copiar, estados |
| `EstudantePagamentosPainel`, `ServicoExtraPagamento`, `modulosPagamento` | chamada do componente | Usam o bloco, não o `response` |
| `types/api.ts`, `types/modulos.ts` | — | Tipos do bloco |
| `lib/termos.guarda.test.ts` | novo caso | Reprova a grafia antiga |
| `CLAUDE.md` | regras 28 e 29 | Bloqueio e grafia |
| Testes (`solicitacoes/PageContent.test.tsx` alterado; `AvisoContaDesvinculada.test.tsx` e `referenciaPagamento.test.tsx` **novos**) | — | Ver validação |
| Demais arquivos | textos e comentários | Só a grafia |

## Validação realizada

- `npx tsc --noEmit` e `npx eslint .`: limpos.
- `npx vitest run`: **28 arquivos, 146 testes**, todos passam.
- `next build`: compila (84 páginas) numa cópia sem a fonte do Google, que o ambiente bloqueia.
- Sem a trava em `enviarDecisao` ou em `submitStudentRequest`, falha o teste respectivo.

**Não validado:** revisão visual no navegador (claro, escuro, celular) e front contra o back-end real.

## Como aplicar

1. `git fetch origin && git diff --stat 81c62f9 origin/main` — vazio = pode substituir.
2. Copiar o conteúdo de `rastreio-frontend/` por cima da raiz.
3. `npx tsc --noEmit && npx eslint . && npm test && npm run build`.

## Fora de escopo

- Regras novas de situação acadêmica (Parte 38).
- Outras grafias europeias (por exemplo «registo», «facturação»).

## Resultado

Parte 33 completa. Parte 34 implementada na tela; falta pagar uma referência de ponta a ponta no ambiente de teste.
