# (feito) Tarefa 62 — Correções da Gestão de Cobranças e das etapas do provedor (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `50e2d2e` (Tarefa 61: superior fixo no código, passo do limite de faltas e selo de recálculo)
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório. **Nenhum arquivo a apagar, mover ou renomear.**
**Ordem de deploy:** **só front-end, sem dependência do back-end.** O plano (no `rastreio-backend`) é só documentação.

---

## Contexto

Correções pedidas depois de usar a Tarefa 58 (Parte 14 do Plano 2):

1. **Gestão de Cobranças aparecia na barra do administrador**, que não tem acesso a ela. A regra de produto é que um usuário **não deve nem saber** que existe uma página que não é para o seu tipo/nível.
2. **O "Voltar" das etapas** de `/financas/configuracoes/provedor` ia para a tela anterior em vez do passo anterior. Pediu-se o nome **"← Passo anterior"** para o distinguir do "Voltar", e que clicar no nome de uma etapa anterior faça o mesmo.
3. Em `/financas/configuracoes/provedor`: tirar o card da nota "Antes de configurar as credenciais" (as etapas já dão as instruções) e o manual de funcionamento (que fica só em `/financas/configuracoes`).

## Decisões de design

- **O manifesto passa a concordar com a tela.** As 4 páginas de Gestão de Cobranças ficam só `academia`. Não corrigi só o caso visto: **auditei todas as páginas** (ver "Validação") e acrescentei um guarda genérico para este tipo de defeito.
- **"← Passo anterior" recua no histórico**, não acrescenta entradas. Avançar continua a acrescentar (o "voltar" do navegador volta uma etapa). Recuar usa `history.go(-n)` quando a etapa de destino está atrás no histórico desta abertura do assistente, e troca a entrada atual quando não está (entrou direto nela). Um segundo clique antes de a URL mudar é ignorado (um duplo clique recuaria duas entradas e sairia do assistente).
- **Dois botões, dois nomes:** "← Passo anterior" (dentro do assistente, em baixo) e "← Voltar para provedores" (o do cartão, que sai do assistente, como pede a regra 17 das subtelas). Não há mais nenhum botão chamado só "Voltar" dentro do assistente.
- **As regras do manual não se perdem:** o manual da página do provedor tinha regras de negócio que o manual de `/financas/configuracoes` não tinha (um único provedor, trocar de provedor, editar e remover credenciais com cobranças pendentes). Mudaram para o manual de `/financas/configuracoes` (nas duas versões, administrador e academia), em vez de serem apagadas.
- **As instruções de adesão ficam só na etapa "O que preparar"**, sem o cartão nem o título "Antes de configurar as credenciais" (componente `InstrucoesDeAdesao`).

## O que foi atualizado e onde

**7 arquivos alterados + este documento** (mais o `CLAUDE.md`).

| Arquivo | O que mudou |
|---|---|
| `src/lib/paginas.ts` | `tipos: ACADEMIA` nas 4 páginas de Gestão de Cobranças (antes `ADMIN_ACADEMIA`) |
| `src/lib/paginas.test.ts` | Dois testes novos: o caso concreto (fora da barra e do acesso do administrador; acessível à academia) e um **guarda genérico** que lê o código das telas das páginas listadas ao administrador e falha se alguma o recusa |
| `src/components/common/Assistente.tsx` | Botão **"← Passo anterior"** (com seta); nomes das etapas já feitas viram botões (`aria-label` "Voltar ao passo N: título"); `useEtapaNaUrl` recua no histórico, com a trilha das etapas e a proteção contra duplo clique |
| `src/components/common/Assistente.test.tsx` | Adaptado ao novo nome; teste de que só as etapas feitas são botões |
| `src/components/paineis/ProvedorPagamentoPainel.tsx` | Sai o manual e o card da nota; `InstrucoesDeAdesao` na etapa "O que preparar"; "Voltar para provedores" |
| `src/components/paineis/ProvedorPagamentoPainel.test.tsx` | Simulador de navegação com **pilha de histórico real**; testes de "Passo anterior" (não cresce o histórico), do nome da etapa (vários passos atrás), do duplo clique (com navegação assíncrona, como no navegador), de "Voltar para provedores" e de que a página não tem o card nem o manual |
| `src/components/paineis/FinanceiroConfiguracoesRootPainel.tsx` | `RegrasDoProvedor`: as 6 regras do provedor nos dois manuais de `/financas/configuracoes` |
| `CLAUDE.md` | Regra 27 (nomes dos botões; sem card nem manual) e regra **30** (página que não é para o tipo não existe para ele) |

## Validação realizada

```
$ npx tsc --noEmit            -> exit 0
$ npx eslint .                -> exit 0
$ npm test                    -> Test Files 31 passed (31) · Tests 162 passed (162)
$ next build                  -> exit 0   (fonte do Google trocada só para compilar; arquivo reposto)
```

- **Provados por mutação:** com `tipos: ADMIN_ACADEMIA` de volta nas cobranças, os dois testes novos do manifesto falham; sem a proteção contra duplo clique, o teste do duplo clique falha.
- **Auditoria no navegador (Chromium sem ecrã, `next build` de produção e servidor real em PostgreSQL):** visitei **todas** as páginas estáticas do manifesto para cada tipo (administrador, academia superior, escola, estudante) à procura de "Acesso Negado", redirecionamentos e 401/403 da API. Antes: o administrador via **Gestão de Cobranças** na barra e, ao abri-la, **"Acesso Negado"** (a única página nesse estado). Depois: o administrador abre 29 páginas (eram 34; 4 são as de cobranças e 1 foi apagada pela Tarefa 61) e **nenhuma** mostra "Acesso Negado"; os únicos sinais são as duas URLs antigas de `/configuracoes/*` que redirecionam para `/modulos/*` (intencional). Os restantes sinais das outras contas são módulos não contratados (Facturação, Serviços extras: já escondidos da barra), `/gerenciamento` e `/testes` a redirecionar, e `/encarregado` para o estudante (desenho: só aparece a quem age como encarregado).
- **No navegador, contra o servidor real, 15 verificações, todas OK:** o administrador não vê o item e `/financas/gestao-cobrancas` e `/anular-mensalidade` o levam ao painel sem ecrã de acesso negado; a página do provedor não tem o card nem o manual; `/financas/configuracoes` tem o manual com as regras do provedor; "← Passo anterior" existe, recua uma etapa e **o histórico não cresce (8 → 8 entradas; antes crescia 7 → 8 → 9)**; clicar no nome "Provedor" a partir de "Credenciais" volta à etapa 1; um **duplo clique** recua um passo e continua no assistente; o "voltar" do navegador, depois disto, anda uma etapa para trás em vez de repetir a mesma; "Voltar para provedores" sai para a lista.
- **Revisão visual** da página do provedor e da etapa de credenciais em claro, escuro e celular (390 px). Vi à mão essas capturas; a barra do administrador foi verificada por texto, não por captura.

## Falha antiga que não é desta tarefa

`next build` não descarrega a fonte do Google no sandbox (sem rede para `fonts.googleapis.com`). Troquei temporariamente a fonte em `layout.tsx` para compilar e repus o arquivo (ele **não** está no pacote). No seu ambiente isto não se aplica.

## Nota sobre o que o teste não mostra

Reproduzi no navegador o botão de baixo ("Voltar" da etapa): ele **já recuava uma etapa**, mas cada clique acrescentava uma entrada ao histórico, e por isso o "voltar" do navegador reentrava na etapa de onde acabava de sair. Esse é o defeito que corrigi. Se o que você viu foi **ir para a tela anterior** ao clicar em "Voltar", o candidato é o "← Voltar" de dentro do cartão (que sai do assistente, por desenho); agora ele diz "Voltar para provedores". Se ainda vir um comportamento diferente, diga em que etapa e em que botão.

## Como aplicar

1. **Confirme a base:** `git fetch origin && git diff --stat 50e2d2e origin/main`. Vazio = pode substituir.
2. **Copie** a pasta `rastreio-frontend/` por cima da raiz (nada a apagar).
3. **Verifique** (abaixo).

## Verificação

```bash
npx tsc --noEmit && npx eslint . && npm test && npm run build
```

Esperado: tudo passa (162 testes). À mão: como administrador, a barra não tem "Gestão de Cobranças"; em `/financas/configuracoes/provedor` → "Configurar credenciais" → "Continuar" duas vezes → "← Passo anterior".

## Observação sobre a Tarefa 61

Quando esta tarefa foi gerada, o back-end 157 ainda não estava no `main` e o administrador recebia **404** em `GET /dominis/avaliacao-final/sem-mecanismo` ao abrir o painel (vinha da Tarefa 61, não desta). **Verificado em 2026-12-24 com o back-end 157 no `main`:** o 404 desapareceu e o administrador não tem nenhum 404/500 da API.

## Fora de escopo

- **Parte 36** (cartões numerados, ordem Intelize, AppyPay, PayPay): entra na etapa "O que preparar", sobre este arquivo.
- **Inventário dos outros processos longos** e a **aprovação do agrupamento da barra** (Parte 14): continuam à espera da sua decisão.
- Confirmação antes de sair do assistente com dados preenchidos ("Voltar para provedores" descarta o formulário, como "Cancelar").
- Páginas restritas do secretário e do professor: a auditoria cobriu administrador, academia (superior e escola) e estudante; **não** criei contas de secretário nem de professor, por isso as páginas restritas a esses perfis ficam por auditar.

## Resultado

Publicada no `main` no commit `9c3260f` (2026-12-23). Desvio: renumerada de 61 para 62 (a Tarefa 61 do repositório é a das Partes 3, 32 e 35). Verificada de novo em 2026-12-24 sobre o `main` completo (front-end `9c3260f` e back-end `879b3ca`, com a Tarefa 157): 15 verificações no navegador e auditoria de todas as páginas do administrador sem "Acesso Negado".

## Checklist

- [x] ✅ Gestão de Cobranças só da academia, com teste do caso e guarda genérico (provados por mutação)
- [x] ✅ Auditoria de todas as páginas por tipo: nenhum outro caso
- [x] ✅ "← Passo anterior" no histórico; nome da etapa feita igual; duplo clique protegido
- [x] ✅ "Voltar para provedores" distinto do passo anterior
- [x] ✅ Página do provedor sem o card da nota e sem o manual; regras movidas para `/financas/configuracoes`
- [x] ✅ `tsc`, `eslint`, 162 testes, `build`, navegador contra o servidor real
