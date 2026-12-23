# (feito) Tarefa 46 — Parte 10: contratação paga de módulos e de excedente de estudantes (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `ee905ca` (a própria Tarefa 45)
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** depende da **Tarefa 142 do `rastreio-backend`** já em produção (API 6.1.0): **o back-end vai primeiro, este front-end logo a seguir**. Sem a 142, as rotas novas respondem 404: o botão "Contratar" abre o pagamento e mostra "Pagamento online indisponível" (a consulta dos métodos falhou), a lista de pedidos mostra "Não foi possível carregar os pedidos" e nada mais da aplicação é afetado. Com a 142 sem esta tarefa, o front antigo continua a funcionar (a 142 só acrescenta rotas). **Pré-requisito operacional:** o FPP precisa ter um provedor ativo no contexto `spuri`; sem ele a tela explica que o pagamento online está indisponível e não deixa tentar.

---

## Contexto

Parte 10 do `Plano de Atualizações 1.md`, lado do front. A Tarefa 45 deixou na página de cada módulo um botão "Contratar" **desativado** à espera do back-end. Com a Tarefa 142 do `rastreio-backend` a academia já pode pagar: cria um pedido, o Spuri emite a cobrança no provedor do Spuri, e o pagamento confirmado ativa o módulo ou soma o limite. O front tem de **guiar a academia por esse caminho**: escolher o plano, escolher como pagar, mostrar a referência ou o QR, acompanhar o pagamento, cancelar o pedido, comprar excedente e ver o histórico. **Quem decide é sempre o servidor**: o front só pede e mostra; a ativação nunca acontece pela resposta de um pedido, só quando o servidor confirma o pagamento.

## O que foi atualizado e onde

**4 arquivos alterados + 3 novos de código**, mais este documento e o da Tarefa 45 movido para "Tarefas feitas".

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/types/modulos.ts` | bloco "Contratação paga e excedente" (linha 196 em diante): `MetodoPagamentoModulo` (199), `PedidoModulo` (237), `CODIGO_PEDIDO_PENDENTE` (294) | Tipos da seção 29.10 da API: métodos, estados do pedido, pedido, pagamento, resultado, pedidos de contratação e de excedente e respostas |
| `src/lib/api/modulos-service.ts` | `assinaturaService`: `metodosPagamento` (58), `contratar` (64), `comprarExcedente` (68), `listarPedidos` (72), `obterPedido` (76), `cancelarPedido` (80) | Seis chamadas novas às rotas da Parte 10 |
| `src/components/paineis/modulosPagamento.tsx` (**novo**) | `usePedidosModulos` (61), `CheckoutPagamento` (104), `PagamentoDoPedido` (195), `descricaoDoPedido` (50), `ehPedidoPendente` (58) | Peças compartilhadas: escolha do método e do telefone (só no GPO), instruções para pagar (referência, "confirme no telemóvel" ou QR), "Já paguei, verificar", cancelamento com confirmação, verificação automática a cada 8 s com a aba visível (para ao fim de ~12 min e quando o pedido deixa de estar aberto) |
| `src/components/paineis/ModuloAssinaturaPainel.tsx` | `PlanoEscolhido` (23); estado dos pedidos (45); `aposPagamento` (67); `acompanhar` (119); `criarPedido` (124); secção "Pagamento do pedido" (151); botões "Contratar" (202 e 220); `CheckoutPagamento` (255); texto dos pacotes de SMS (261) | O botão "Contratar" deixa de ser desativado: cada plano tem o seu. Escolher o plano abre o pagamento; o pedido aberto do módulo aparece no topo; com um pedido aberto os botões ficam desativados. Depois de pago, recarrega o estado do módulo e os módulos do contexto (os avisos de módulo inativo desaparecem) |
| `src/components/paineis/MinhaAssinaturaPainel.tsx` | pedidos (35); `acompanhados` (42); `aposPagamento` (75); `visiveis` e `acompanhar` (84 e 85); `podeExcedente` (91); "Pagamentos em aberto" (101); `ExcedenteCompraPainel` (179); `PedidosModulosPainel` (219) | "Pagamentos em aberto" no topo (inclui o resultado do pedido acompanhado), compra de excedente e histórico de pedidos |
| `src/components/paineis/ExcedenteCompraPainel.tsx` (**novo**) | — | Compra de excedente: quantidade, cotação por módulo (a mesma do servidor), pagamento. Só com a Gestão Acadêmica paga em curso; mudar a quantidade invalida a cotação |
| `src/components/paineis/PedidosModulosPainel.tsx` (**novo**) | — | Histórico de pedidos (data, pedido, valor, forma de pagamento e estado) |
| `src/docs/Tarefas feitas/46 - …md` (**novo**) | — | Este documento |
| `src/docs/Tarefas feitas/45 - …md` | cabeçalho e fim | Documento da Tarefa 45 passa a **feito** (ver "Arquivos a mover") |

### O que cada perfil vê

Só a **academia** tem estas telas (a guarda de rota e o menu escondem a página de assinatura do secretário; o servidor também recusa).

- **Página do módulo** (`/assinatura/<módulo>`): cada plano tem "Contratar". Nos módulos por estudante o preço é o do limite informado, e o pedido leva **o limite da cotação mostrada** (não o texto digitado depois). Em Facturação (preço fixo) não há limite. Escolher o plano mostra "Total … Escolha como pagar", com as três caixas de método que já existem nos pagamentos de estudante (só as que o provedor do Spuri aceita). No GPO pede o telefone. Confirmar cria o pedido e mostra como pagar: **referência** (entidade e referência), **pedido no telemóvel** ou **QR**. O módulo só ativa quando o pagamento for confirmado; a página verifica sozinha a cada poucos segundos e tem "Já paguei, verificar". Se pagou, mostra "Pagamento confirmado" e os avisos de módulo inativo desaparecem.
- **Pedido igual já aberto:** o servidor devolve o mesmo pedido e o front mostra-o. **Pedido diferente com um aberto:** o front não cria outro, mostra o aberto e explica que é preciso pagá-lo ou cancelá-lo (o servidor responde `409 pedido_pendente`). **Cancelar pedido** pede confirmação e libera o módulo; se o pagamento já tinha entrado, mostra o estado verdadeiro em vez de cancelar.
- **Minha assinatura** (`/assinatura`): "Pagamentos em aberto" no topo (e o resultado do pagamento que acabou de acompanhar), "Mais estudantes (excedente)" e "Pedidos e pagamentos". O excedente só se oferece com a Gestão Acadêmica **paga** em curso (a demonstração não conta); calcula por módulo e mês, mostra o total, e o limite só sobe depois do pagamento completo. Se parte do excedente não foi aplicada porque um módulo perdeu o período, avisa que deve contactar o suporte do Spuri.
- **Sem provedor do Spuri configurado:** "Pagamento online indisponível", sem botões inúteis.
- **Comunicação** (pacotes de SMS) continua sem contratação, com o aviso de que ainda não está disponível (Parte 23).

**Decisões de UI já fechadas:** reaproveitar `MetodoPagamentoSelector`, `ReferenciaPagamento`, `Qr` e `AvisoMetodosIndisponiveis` (os dos pagamentos de estudante) em vez de criar peças paralelas; o estado do pedido vem sempre do servidor (nenhum estado é calculado no front); o pedido que a pessoa acompanha **não some** quando deixa de estar aberto (pago, cancelado), para a confirmação aparecer.

## Validação realizada

**Ambiente:** Node e `npm ci` no clone de `main` @ `ee905ca`. **Não vi as telas num navegador** (não há navegador neste ambiente) e **não testei contra um provedor de pagamento real**.

**Baseline de `main`:** `npx tsc --noEmit` sem erros; `npx eslint .` com **6 problemas antigos** (2 erros e 4 avisos): `src/app/(full-width-pages)/verificar-email/[token]/page.tsx:29` (`react-hooks/set-state-in-effect`), `src/app/(painel)/estudantes/cadastrar/SelecaoContextoMassa.tsx:80` e `:115` (diretiva de eslint sem uso), `src/components/calendar/Calendar.tsx:102` (`react-hooks/purity`), `src/layout/AppSidebar.tsx:186` (diretiva sem uso) e `:188` (`react-hooks/exhaustive-deps`).

**Com a mudança:** `npx tsc --noEmit` **sem erros**; `npx eslint .` com **exatamente os mesmos 6 problemas** (comparados por arquivo, linha e regra, em JSON), nenhum novo. `next build` **falha só ao buscar a fonte Outfit no Google Fonts** (limitação de rede do ambiente, não erro de código). `package.json`, `package-lock.json` e `yarn.lock` **sem alteração** (o `npm ci` mexeu no `yarn.lock` e a alteração foi descartada).

**Comportamento das telas, de verdade:** num harness **fora do repositório** (jsdom, Testing Library e esbuild, com o serviço de API simulado; nada foi acrescentado ao `package.json` e o harness não vai no pacote) as telas reais foram renderizadas e usadas: **19 testes passam, 0 falham**. Cobrem: contratar por estudante até pagar (referência mostrada, corpo do pedido, verificar, "Pagamento confirmado", recarregar o estado e o contexto de módulos); o limite enviado ser o da cotação; GPO exigir telefone e enviá-lo; QR; `409 pedido_pendente`; erro do servidor no checkout; provedor indisponível; cancelar (e cancelar um pedido já pago); verificação automática que confirma sozinha e para de consultar; pagamento recebido com ativação em curso; excedente sem período em curso; Facturação sem limite; Comunicação sem botão; excedente (cotar, pagar, cotação invalidada ao mudar a quantidade, demonstração não compra, pedido aberto esconde o formulário); histórico.

**Ciclo regra desfeita → teste que falhou** (cada regra foi desfeita, o harness correu, o arquivo foi restaurado):

| Regra desfeita | Teste que falhou |
| --- | --- |
| O limite do pedido vem do texto digitado e não da cotação mostrada | "o limite enviado é o da cotação mostrada…" |
| GPO sem telefone é enviado | "GPO exige telefone e envia-o…" |
| Pagamento confirmado não recarrega o estado nem os módulos | "contratar por estudante…" e "verificação automática…" |
| `409 pedido_pendente` deixa de ser tratado | "409 pedido_pendente: não cria outro, mostra o aberto" |
| A verificação automática não pergunta ao provedor | "verificação automática: confirma sozinha…" |
| A cotação antiga sobrevive à mudança da quantidade do excedente | "excedente: mudar a quantidade invalida a cotação…" |
| O pedido acompanhado some quando fica pago (Minha assinatura) | "Minha assinatura: o pagamento acompanhado não some…" |

**O harness encontrou um defeito real, já corrigido:** quando a tela abria com um pedido aberto (ou a pessoa o acompanhava) e ele passava a pago, a secção desaparecia no mesmo instante e a confirmação "Pagamento confirmado" nunca aparecia. Passou a manter visível o pedido acompanhado, nas duas telas.

**Limitações:** a parte visual (aparência, responsividade, tema escuro) foi conferida só por tipos, lint e testes do DOM. Se o provedor devolver, no `REF`, uma resposta sem entidade e referência (o caso da AppyPay), a tela mostra a resposta do provedor como os pagamentos de estudante já fazem. O teste real depende de uma academia com provedor do Spuri em sandbox.

## Como aplicar

1. **Confirme que a base não mudou:** `git diff --stat ee905ca HEAD -- src/app src/components src/context src/lib src/types src/layout src/docs`. Vazio = pode substituir; se aparecer algum arquivo que esta tarefa altera, não substitua e avise. (Não consegui reverificar o remoto na hora de entregar, só a base do clone: confirme também que `git log --oneline -1 origin/main` é `ee905ca`.)
2. **Confirme que o back-end da Tarefa 142 já está em produção** (`GET /academia/modulos/pagamento` não pode dar 404).
3. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
4. **Rode o bloco git** do final da entrega (ele apaga o documento antigo da 45 da "Lista de Tarefas", faz o `add`, o commit e o push).
5. **Verifique** (abaixo).

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

Esperado: `tsc` sem erros; `eslint` com exatamente os 6 problemas antigos listados acima e nenhum novo. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte essa alteração. Teste manual sugerido, com o provedor do Spuri em sandbox: (1) academia sem módulo → "Gestão Acadêmica" → informar o limite → "Contratar" um plano → pagar por referência → o módulo ativa sozinho e o aviso de módulo inativo some; (2) repetir com o pedido aberto e outro plano → o front mostra o pedido aberto; (3) cancelar e refazer; (4) com a Gestão paga, comprar excedente em "Minha assinatura" e conferir que o limite só sobe depois de pagar; (5) Facturação: contratar sem informar limite.

## Fora de escopo

- **Back-end** (pedidos, cobrança no provedor do Spuri, ativação no pagamento): Tarefa 142 do `rastreio-backend`.
- **Pacotes de SMS da Comunicação** (compra e cota): Parte 23.
- **Pagamento e cancelamento manuais pelo FPP** e a tela do FPP para ver os pedidos de uma academia: Parte 11.
- **Avisos de fim de período e de limite próximo**: Parte 12.
- **Desativar todos os botões de ação** de um módulo inativo (continua só nos formulários e nos botões marcados com a prop `acao`): tarefa de acabamento, tela a tela.
- **Testes automatizados no repositório:** o projeto não tem executor de testes; o harness usado não foi acrescentado (exigiria dependências novas no `package.json`).

## Marcar como feito

Já feito: `**Estado:** feito`, `(feito)` no título, secção **Resultado** e documento em `src/docs/Tarefas feitas/`.

## Checklist

- [x] Base conferida (clone de `main` @ `ee905ca`; reconfirme com o comando acima)
- [x] Pasta copiada por inteiro (4 alterados, 3 novos de código, 2 documentos)
- [x] `npx tsc --noEmit` sem erros
- [x] `npx eslint .` sem problemas novos
- [x] `package.json`, `package-lock.json` e `yarn.lock` sem alteração
- [x] Estado **feito**, secção **Resultado** adicionada, documento em `src/docs/Tarefas feitas/`

## Resultado

A página de cada módulo passou a permitir contratar: o botão "Contratar" ficou ativo, com escolha do método, referência, pedido no telemóvel ou QR, verificação automática do pagamento, cancelamento do pedido e atualização dos avisos de módulo inativo quando o pagamento é confirmado. "Minha assinatura" ganhou os pagamentos em aberto, a compra de excedente e o histórico de pedidos. Desvio: o harness de testes das telas ficou fora do repositório (o projeto não tem executor de testes). Validação: `tsc` limpo, `eslint` idêntico ao baseline, 19 testes de comportamento passam, e a parte visual não foi vista num navegador.
