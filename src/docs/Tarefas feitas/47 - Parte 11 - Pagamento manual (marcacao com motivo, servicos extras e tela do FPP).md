# Tarefa 47 — (feito) Parte 11 — Pagamento manual: marcação com motivo, mensalidades de serviço extra e tela do FPP (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `ef1327b`
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** depende da **Tarefa 143 do `rastreio-backend`**, que deve ir para produção **antes ou junto**. A API passa de 6.1.0 para **7.0.0 (MAJOR)**: o `motivo` passa a ser obrigatório e o campo `observacao` deixa de existir nas rotas de pagamento externo. Com este front-end e o back-end antigo, o botão "Marcar como pago" envia `motivo` e a rota antiga o ignora (continua a funcionar, sem o motivo gravado). Com o back-end novo e o front-end antigo, o botão atual **falha com 400** (sem `motivo`). Por isso: back-end primeiro, front-end logo a seguir.

---

## Contexto

Plano de Atualizações 1, **Parte 11 — Pagamento manual**. Do lado do estudante, a academia (e o secretário) já podia marcar uma cobrança ou mensalidade como paga fora da plataforma, mas sem motivo, sem forma de pagamento e sem data, e só para mensalidades. Agora (a) o motivo é obrigatório e a forma, a referência e a data do pagamento são opcionais; (b) as mensalidades de **serviço extra** sem cobrança em aberto também se marcam como pagas; (c) o **FPP** ganha uma tela para marcar como paga a cobrança do Spuri (módulo ou excedente) e para **atribuir um módulo** que a academia pagou por fora, sempre com o código de 6 dígitos enviado ao e-mail dele.

## O que foi atualizado e onde

**9 arquivos alterados + 3 novos** (a tela, a rota e este documento).

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/types/api.ts` | `FormaPagamentoManual`, `PagamentoExternoInput` (linha 1841 em diante), `PagamentoExternoMensalidadesInput`, `PagamentoExternoServicoExtraInput` | `motivo` obrigatório; `observacao` sai; entram `forma_pagamento`, `data_pagamento` e `valor` (conferência). Tipo novo para o lançamento de serviço extra |
| `src/types/modulos.ts` | `PedidoModulo.metodo` (linha 247); bloco "Parte 11" (linha 298 em diante) | O método do pedido aceita `MANUAL`. Tipos novos: `PedidoFPP`, `PreviaPagamentoManual`, pedidos de solicitação (cobrança e atribuição) e respostas de solicitar e confirmar |
| `src/lib/api/services.ts` | `financeiroService.registrarPagamentoExternoCobranca` (linha 1044); `registrarPagamentoExternoServicoExtra` (linha 1046, **novo**) | O corpo da marcação passa a ser obrigatório (leva o motivo). Função nova para `POST /financeiro/servicos-extras/obrigacao/pago-externamente` |
| `src/lib/api/modulos-service.ts` | `modulosAdminService` (linha 106 em diante) | Três funções novas do FPP: `listarPedidosPagamentoManual`, `solicitarPagamentoManual` e `confirmarPagamentoManual` |
| `src/components/paineis/financeiroShared.tsx` | `FORMAS_PAGAMENTO_MANUAL`, `hojeEmLuanda`, `validarPagamentoManual`, `paraDadosPagamentoManual`, `CamposPagamentoManual` (linhas 598 a 627, **novos**) e `PagamentoExternoDialog` (linha 685) | O diálogo "Marcar como pago fora da plataforma" ganha motivo (obrigatório, até 300 caracteres), forma, referência e data (não futura); valida antes de enviar. Os campos ficam num componente reutilizável, usado também pela tela do FPP |
| `src/components/paineis/ServicosExtrasSolicitacoesPainel.tsx` | `marcar` (linha 34), botão (linha 141) e diálogo (linha 156) | Em "Ver mensalidades", cada mensalidade pendente ganha **Marcar como pago**, que abre o mesmo diálogo e chama a rota nova. Depois recarrega as mensalidades |
| `src/components/paineis/PagamentosManuaisPainel.tsx` (**novo**) | `PagamentosManuaisPainel` | Tela do FPP: lista de pedidos de qualquer academia (filtro por código), botão **Marcar como pago** nas cobranças marcáveis, botão **Atribuir módulo pago por fora** e o modal em dois passos (preencher e pedir o código; digitar o código e confirmar). Mostra as etiquetas "Pago fora do sistema" e "Pago também no provedor: devolver" |
| `src/app/(painel)/configuracoes/pagamentos-manuais/page.tsx` (**novo**) | — | Rota `/configuracoes/pagamentos-manuais` |
| `src/lib/route-guards.ts` | regra da rota nova (linha 133) | A rota é de administrador; a tela só funciona para o FPP (o servidor exige FPP) |
| `src/layout/AppSidebar.tsx` | menu de configurações do admin (linhas 169 e 379) | Entrada **Pagamentos manuais** ao lado de "Preços dos módulos" |
| `src/components/paineis/PedidosModulosPainel.tsx` | `NOME_DO_METODO` | `MANUAL` aparece como "Pago fora da plataforma" no histórico de pedidos da academia |

**Comportamento resultante**
- **Academia e secretário:** o diálogo de "pago fora da plataforma" exige o motivo; forma, referência e data são opcionais (data vazia = hoje; futura é recusada). O valor é sempre o cobrado: só se aceita pagamento total. A ação continua definitiva (o aviso no diálogo diz que não se cancela, anula nem reativa depois).
- **FPP:** na tela nova vê todos os pedidos; "Marcar como pago" e "Atribuir módulo" abrem o modal. Nada muda até digitar o código recebido por e-mail; repetir a confirmação devolve "já estava registado". Na atribuição, o limite de estudantes só aparece nos módulos que cobram por estudante e a data de início só vale sem período pago em curso.
- Os módulos atribuídos à mão aparecem à academia como pedido com método "Pago fora da plataforma".

## Validação realizada

- **Ambiente:** Node 20 (sandbox), dependências instaladas com `npm ci`; o `yarn.lock` tocado pelo `npm` foi **descartado** (não segue na entrega).
- **Baseline (`main` @ `ef1327b`, clone limpo):** `npx tsc --noEmit` sem erros (saída 0) e `npx eslint .` com **6 problemas antigos** (2 erros e 4 avisos): `verificar-email/[token]/page.tsx` (`set-state-in-effect`), `components/calendar/Calendar.tsx` (`Date.now` impuro), dois avisos de `eslint-disable` sem uso em `estudantes/cadastrar/SelecaoContextoMassa.tsx` e dois avisos em `layout/AppSidebar.tsx`.
- **Com a mudança (clone limpo de `main` com a pasta por cima):** `tsc` sem erros (saída 0) e `eslint .` com **exatamente os mesmos 6 problemas** (o único deslocamento é a numeração das linhas dos dois avisos antigos de `AppSidebar.tsx`, por causa da linha nova do menu). Nenhum problema novo.
- **`next build`:** falha **só** ao buscar `Outfit` em `fonts.googleapis.com` (sem rede no ambiente de validação), antes de compilar as páginas. Não é erro de código.
- **Não validado:** a parte visual não foi vista num navegador, e a integração real com o back-end da Tarefa 143 não foi exercitada a partir do front-end. O contrato foi conferido contra os testes HTTP do back-end (código por e-mail, confirmação, repetição e lista do FPP).

## Como aplicar

1. **Confirme que a base não mudou:** `git diff --stat ef1327b HEAD -- src/types/api.ts src/types/modulos.ts src/lib/api/services.ts src/lib/api/modulos-service.ts src/components/paineis/financeiroShared.tsx src/components/paineis/ServicosExtrasSolicitacoesPainel.tsx src/components/paineis/PedidosModulosPainel.tsx src/lib/route-guards.ts src/layout/AppSidebar.tsx`. Vazio = pode substituir; se aparecer algum arquivo, ele mudou depois da base: não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
3. **Verifique** (abaixo).

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

`tsc` sem erros; `eslint` com os 6 problemas antigos e nenhum novo. Se o `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte a alteração.

## Fora de escopo

- **Pacotes de SMS** e o **recibo** no pagamento manual: entram com as Partes 23 e 12 do plano principal.
- Cortesia (módulo sem cobrança) e "desfazer" uma marcação: não existem (a marcação é definitiva).
- Pagamento parcial.
- Tela de histórico das solicitações do FPP (só a lista de pedidos).
- Back-end: **Tarefa 143 do `rastreio-backend`**.

## Resultado

Botão e diálogo de pagamento externo com motivo obrigatório, forma, referência e data; marcação de mensalidades de serviço extra; tela do FPP em `/configuracoes/pagamentos-manuais` com solicitação e confirmação por código de e-mail. `tsc` limpo e `eslint` idêntico ao baseline; `next build` só falhou por rede (Google Fonts).
