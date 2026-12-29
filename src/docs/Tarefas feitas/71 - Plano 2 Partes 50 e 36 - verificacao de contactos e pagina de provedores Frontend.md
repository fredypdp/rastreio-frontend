# (feito) Tarefa 71 — Plano 2, Partes 50 e 36: verificação de contactos e página de provedores (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `7b4d18c`
**Depende de:** nada novo no back-end (Tarefa 166 do `rastreio-backend` só acrescenta testes para a Parte 50).
**Ordem de deploy:** qualquer ordem.

---

## Contexto

- **Parte 50:** o perfil do secretário, professor e encarregado não mostrava o estado do e-mail nem tinha como o verificar, e o cartão do telefone sumia em silêncio.
- **Parte 36:** ordem Intelize, AppyPay, PayPay e passo a passo em cartões. A integração com a Intelize (Parte 37) **não** foi feita.

## Decisões

- A Intelize não vem no catálogo do servidor: entra na lista só na tela, como "em preparação". Quando o servidor a trouxer, a entrada fixa deixa de ser usada.
- Sem provedor ativo nem credenciais guardadas, a página abre na Intelize (a primeira da lista), e aí não mostra "Configurar credenciais" nem a tabela de credenciais.
- No assistente, escolher a Intelize deixa só as etapas "Provedor" e "O que preparar", com "Concluir".
- AppyPay mantém os textos de antes, em cartões; PayPay mostra os passos gerais.
- As caixas do cartão de conferência são só um apoio de leitura: não são guardadas.
- O cartão do telefone só passa a explicar a indisponibilidade no perfil das contas-pessoa; nas outras telas continua como antes.

## O que foi atualizado e onde

| Arquivo | O que mudou |
| --- | --- |
| `src/lib/provedores.ts` (**novo**) | ordem dos provedores num só lugar e Intelize em preparação |
| `src/components/paineis/AdesaoAoProvedor.tsx` (**novo**) | cartões numerados e de conferência; texto da Intelize copiado do plano |
| `src/components/paineis/ProvedorPagamentoPainel.tsx` | usa a ordem e os cartões; estado "em preparação"; sai `InstrucoesDeAdesao` |
| `src/components/paineis/ProvedorPagamentoPainel.test.tsx` | testes passam a escolher a aba AppyPay; 4 testes da Parte 36 |
| `src/components/user-profile/ContaPessoaCard.tsx` | cada contacto com o seu estado e ação de verificação |
| `src/components/user-profile/VerificacaoEmailCard.tsx` (**novo**) | estado do e-mail e envio do link |
| `src/components/user-profile/VerificacaoTelefoneCard.tsx` | `explicarIndisponivel` |
| `src/components/user-profile/VerificacaoContatos.test.tsx` (**novo**) | secretário, professor, encarregado e casos indisponíveis |
| `src/components/user-profile/ContaPessoaCard.test.tsx` | simula o cartão novo |
| `CLAUDE.md` | regras 27, 27b e 31; nota sobre o `next build` no sandbox |

## Validação

- `npx tsc --noEmit` sem erros; `npx eslint .` sem problemas; `npm test`: 40 arquivos, 194 testes a passar (base: 185).
- `next build`: no sandbox falha só na fonte do Google; com a fonte substituída temporariamente compilou, e o arquivo foi reposto.
- Cartões da Intelize e do e-mail vistos em capturas a 390 px, claro e escuro (HTML estático com o CSS do build; os ícones não aparecem nesse modo). O resto das telas **não** foi visto num navegador.

| Regra desfeita | Resultado |
| --- | --- |
| ordem dos provedores trocada | 2 testes falharam |
| um espaço a mais no texto da Intelize | 2 testes falharam |
| sem o cartão de e-mail no perfil | 5 testes falharam |

## Como aplicar

1. `git fetch origin && git diff --stat 7b4d18c origin/main -- CLAUDE.md src/components/paineis src/components/user-profile src/lib`. Vazio = pode copiar.
2. Copie o conteúdo do zip para a raiz do repositório.
3. `npx tsc --noEmit`, `npx eslint .`, `npm test`.

## Fora de escopo

Integração com a Intelize (Parte 37) e a Parte 25, que é só back-end.

## Resultado

Partes 50 e 36 implementadas na interface.
