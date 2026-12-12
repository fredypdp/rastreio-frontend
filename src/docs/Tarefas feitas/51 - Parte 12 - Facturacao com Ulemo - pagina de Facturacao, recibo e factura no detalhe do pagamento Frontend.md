# (feito) Tarefa 51 — Parte 12 — Facturação com Ulemo: página de Facturação, recibo e factura no detalhe do pagamento (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `b76a388` (Tarefa 50). `git fetch` feito antes de entregar: `origin/main` continuava em `b76a388`.
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório (**nenhum arquivo a apagar, mover ou renomear**)
**Ordem de deploy:** **depende da Tarefa 147 do `rastreio-backend` (Parte 12, API 7.1.0) já em produção.** Sem ela, a página `/facturacao` mostra erro ao carregar e o recibo no detalhe do pagamento mostra "Não foi possível consultar o recibo". Nada que já funciona deixa de funcionar: só se acrescentam uma página, dois blocos no detalhe do pagamento e um item do menu.

---

## Contexto

Parte 12 do `Plano de Atualizações 1.md` (Facturação com o Ulemo), lado do front-end. O Ulemo emite as facturas e os recibos; o servidor passa a emitir sozinho o comprovativo de cada pagamento confirmado (Tarefa 147 do `rastreio-backend`). Aqui ficam as telas: (1) a página **Facturação**, onde a academia vê os documentos, emite factura, reemite o que ficou à espera e credita com nota de crédito, e configura o Ulemo; o **FPP** vê a mesma página para a facturação **do Spuri** (a que emite às academias); (2) o **recibo** de cada pagamento no detalhe da cobrança, para quem pagou (estudante, encarregado, academia, secretário); (3) a **factura** de uma cobrança em aberto, só para a academia dona.

## Decisões de design

- **Uma página, dois emissores.** `/facturacao` serve a academia (chama `/facturacao/…`) e o FPP (chama `/admin/facturacao/…`); o painel escolhe o serviço pelo tipo de usuário. Outros administradores (`adm`, `gerente`) e outros tipos veem acesso negado (o guard de rota já os barra; o servidor também).
- **O que o secretário vê:** com `financeiro.ver` abre a página, **consulta** os documentos e baixa PDFs; com `financeiro.gerir` também emite documentos à espera. **Credenciais, regras fiscais e nota de crédito não aparecem** para ele (são reservadas à conta da academia no servidor; aqui só se esconde o que o servidor recusaria).
- **Credenciais Ulemo:** campos de senha, enviadas uma vez e **nunca mais exibidas**: a tela mostra só a ponta mascarada que o servidor devolve. O servidor verifica as chaves no Ulemo antes de guardar (422 se as recusa, 503 se o Ulemo não responde); a tela mostra a mensagem. Chaves guardadas noutro ambiente (por exemplo, de teste, com o servidor em produção) aparecem com um aviso: **não estão a ser usadas**.
- **Quando faltam credenciais:** duas opções com um exemplo curto cada (esperar por mim, recomendado; ou emitir sozinho depois), como pedido. O valor inicial vem do servidor (`manual`).
- **Cada estado de documento explica o que está a acontecer** em frase simples e diz o que fazer (sem credenciais, a emitir, a confirmar no Ulemo, recusado), sem jargão. As ações só aparecem para quem pode: **PDF** (emitido), **Emitir** (à espera, recusado ou a confirmar, para quem gere), **Nota de crédito** (só factura ou factura/recibo emitida e só a conta da academia ou o FPP). **Num documento emitido pelo Spuri a uma academia, a academia só vê o resultado e baixa o PDF**; não vê estados internos nem pode agir (o servidor também esconde os erros da emissão do Spuri).
- **Nota de crédito:** modal com o valor (pré-preenchido com o que ainda se pode creditar, validado com `lerValor`), motivo (rectificação ou anulação) e causa (até 60 caracteres, como o Ulemo exige). O servidor garante que a soma nunca passa do original.
- **Recibo no detalhe do pagamento** (`SubtelaDetalheCobranca`, a tela única de cada pagamento: vale para o estudante, o encarregado, a academia e o secretário): só aparece para cobrança **paga de verdade** (não em duplicidade nem com valor divergente). Mostra número e data e baixa o PDF; "a ser preparado" quando ainda não saiu, com botão **Atualizar**; **nunca** mostra erros de emissão ao pagador. Cobrança que não é de quem pergunta responde 404 e o bloco some.
- **Factura da cobrança em aberto:** só onde a prop `onPagoExternamente` já existe (a academia dona); mostra a factura se já existe, ou o botão **Emitir factura** (desativado com o módulo Facturação inativo, como as outras ações). O recibo desse pagamento sai ligado a essa factura.
- **Recibo dos módulos que a academia paga ao Spuri:** aparece na lista da página Facturação (documentos "Emitido pelo Spuri"), não no detalhe de pedido de módulo (que não tem o id da cobrança nessa tela).
- **Módulo:** `/facturacao` entra em `MODULO_DA_PAGINA` (módulo `facturacao`): com o módulo inativo, as ações ficam desativadas e a consulta continua.
- **Regra 12 do `CLAUDE.md`:** nada da tecnologia de proteção e auditoria aparece nos arquivos novos (varredura prescrita: só as ocorrências antigas da landing, Tarefa 50).
- **Regra 14 nova no `CLAUDE.md`** com estas decisões.

## O que foi atualizado e onde

**7 arquivos alterados + 6 novos (mais este documento).**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/types/facturacao.ts` (**novo**) | `EmissorFacturacaoView` (l. 33), `DocumentoFacturacao` (l. 70), `ReciboDoPagamento` (l. 136) | Tipos do contrato da seção 30 da Documentação da API |
| `src/lib/api/facturacao-service.ts` (**novo**) | `normalizarListaDocumentos` (l. 28), `servicoDoEmissor` (l. 43), `facturacaoService` (l. 84), `facturacaoSpuriService` (l. 87), `reciboService` (l. 90) | Chamadas à API: configuração, credenciais, documentos, PDF, factura, emitir, nota de crédito, recibo de quem pagou. Um só construtor para os dois emissores. Lista `null` do servidor normalizada num ponto só |
| `src/lib/api/index.ts` | linha 24 | Exporta os três serviços |
| `src/lib/utils/baixar-blob.ts` (**novo**) | `nomeSeguroDeArquivo` (l. 6), `baixarBlob` (l. 11) | Salva o PDF baixado pela API autenticada; o nome é escolhido aqui e só leva caracteres seguros |
| `src/components/paineis/FacturacaoPainel.tsx` (**novo**) | `ajudaDoEstado` (l. 62), `FacturacaoPainel` (l. 81), `Conteudo` (l. 101), `Documentos` (l. 166), ações só do emissor (l. 278), `NotaCreditoModal` (l. 331), `Configuracao` (l. 390) | A página: abas Documentos e Configuração, filtros, tabela com ajuda por estado, emitir, PDF, nota de crédito, credenciais, modo sem credenciais e regras fiscais |
| `src/components/paineis/ReciboDoPagamento.tsx` (**novo**) | `ReciboDoPagamento` (l. 27), `FacturaDaCobranca` (l. 102) | O recibo (quem pagou) e a factura (academia dona, cobrança em aberto) |
| `src/components/paineis/financeiroShared.tsx` | import (l. 2), `cobrancaEstaPaga` (l. 1005), `cobrancaEmAbertoParaFactura` (l. 1011), `SubtelaDetalheCobranca` (l. 1053; blocos na l. 1181) | O detalhe do pagamento ganha o recibo (paga) e a factura (em aberto, academia dona). Nada mais mudou nessa tela |
| `src/app/(painel)/facturacao/page.tsx` (**novo**) | `FacturacaoPage` (l. 9) | Rota `/facturacao` |
| `src/lib/route-guards.ts` | entrada `/facturacao` (l. 213) | Só `admin` e `academia`; os outros voltam para `/` |
| `src/lib/perfil-efetivo-regras.ts` | l. 43 | O secretário só abre `/facturacao` com `financeiro.ver` |
| `src/lib/modulos/rotas.ts` | l. 22 | A página pertence ao módulo `facturacao` |
| `src/layout/AppSidebar.tsx` | item "Facturação" (l. 55), regra de visibilidade (l. 333) | Menu "Facturação" para a academia (o secretário só com `financeiro.ver`, pela regra existente) e para o FPP; some para os outros |
| `CLAUDE.md` | regra 14 (l. 47), item 4 de "A confirmar" (l. 80), mapa de páginas | Regra nova da Facturação |
| `src/docs/Tarefas feitas/51 - …Frontend.md` (**novo**) | — | Este documento |

### Contrato usado (Documentação da API 7.1.0, seção 30)

`GET/PUT /facturacao/configuracao`, `PUT/DELETE /facturacao/credenciais`, `GET /facturacao/documentos` (+ `/:id`, `/:id/pdf`), `POST /facturacao/facturas`, `POST /facturacao/documentos/:id/emitir`, `POST /facturacao/documentos/:id/notas-credito`, `GET /facturacao/recibos/cobranca/:cobranca_id` (+ `/pdf`), e as mesmas sob `/admin/facturacao/…` para o FPP. O cabeçalho `X-Educando` do encarregado já vai em todas as chamadas (o cliente HTTP o acrescenta fora das rotas de conta).

## Validação realizada

**Baseline de `main` @ `b76a388`:** `npx tsc --noEmit` sem erros; `npx eslint .` com **6 problemas antigos** (2 erros e 4 avisos): `src/app/(full-width-pages)/verificar-email/[token]/page.tsx` (`set-state-in-effect`), `src/app/(painel)/estudantes/cadastrar/SelecaoContextoMassa.tsx` (2 avisos), `src/components/calendar/Calendar.tsx` (`purity`), `src/layout/AppSidebar.tsx` (2 avisos, `exhaustive-deps` e diretiva sem uso).

**Clone novo de `main` @ `b76a388` com a pasta `rastreio-frontend/` copiada por cima, `npm ci`:**

```
npx tsc --noEmit  → sem erros
npx eslint .      → 6 problemas: exatamente os mesmos do baseline, nenhum novo (nenhum nos arquivos entregues)
npx next build    → ver abaixo
```

**`next build`:** falha **só** por `fonts.googleapis.com` (limitação de rede do ambiente de validação, não erro de código). Para ainda assim provar que tudo compila, troquei **temporariamente** o import da fonte em `src/app/layout.tsx` por um valor local, corri o build e **restaurei** o arquivo (não está na entrega): `✓ Compiled successfully`, 73 de 73 páginas geradas, com `/facturacao` na lista de rotas. A varredura da regra 12 do `CLAUDE.md` não acha nada nos arquivos novos (só as ocorrências antigas da landing, Tarefa 50). `package.json`, `package-lock.json` e `yarn.lock` ficaram intactos (o `npm ci` alterou o `yarn.lock` e a alteração foi descartada).

**O que não foi possível validar:** a parte **visual** (a página, o detalhe do pagamento, o modal) **não foi vista num navegador**, e o front-end **não tem testes automatizados**. As chamadas à API correspondem ao contrato, que o backend prova com testes de ponta a ponta (Tarefa 147), inclusive o recibo visto pelo encarregado com `X-Educando`. Convém abrir `/facturacao` como academia, como secretário (só consulta) e como FPP, e abrir o detalhe de um pagamento pago.

## Como aplicar

1. **Confirme que a base não mudou:** `git fetch origin && git diff --stat b76a388 origin/main -- CLAUDE.md src/components/paineis/financeiroShared.tsx src/layout/AppSidebar.tsx src/lib/api/index.ts src/lib/modulos/rotas.ts src/lib/perfil-efetivo-regras.ts src/lib/route-guards.ts`. Vazio = pode substituir; se aparecer algum arquivo, ele mudou depois da base — não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
3. **Verifique** (abaixo) e faça o commit com o bloco git entregue.
4. **Deploy:** só depois da Tarefa 147 do `rastreio-backend` em produção.

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

`tsc` sem erros; `eslint` com exatamente os 6 problemas antigos acima e nenhum novo. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte a alteração (`git checkout yarn.lock package-lock.json`).

## Fora de escopo

- **Backend** (emissão, fila, cópia no Mega, e-mail, rotas): Tarefa 147 do `rastreio-backend`.
- **Recibo no detalhe do pedido de módulo** que a academia paga ao Spuri: aparece na lista de documentos da página Facturação; a tela de pedidos não tem o id da cobrança.
- **Pacotes de SMS** (Parte 23): geram recibo do Spuri quando a cobrança deles levar a academia pagadora, como a dos módulos.
- **Emitir factura a partir de uma lista de cobranças** na própria página Facturação: hoje a factura sai do detalhe da cobrança em aberto (de onde se sabe qual é).
- **Perguntas ao Ulemo e ao contabilista** (FR sem factura, NIF de consumidor final, isenção do ensino, IVA dos módulos): estão no plano (Parte 12). Os textos de regras fiscais da tela dizem que os valores iniciais precisam de confirmação.
- Testes automatizados de interface (o repositório não tem).

## Marcar como feito

Já está: `**Estado:** feito`, `(feito)` no título, secção **Resultado** no fim, documento em `src/docs/Tarefas feitas/`.

## Checklist

- [x] Base conferida (`main` @ `b76a388`, sem alterações em `origin/main` na entrega)
- [x] Pasta copiada por inteiro (7 alterados, 6 novos mais este documento)
- [x] `npx tsc --noEmit` sem erros
- [x] `npx eslint .` sem problemas novos (os 6 antigos, iguais)
- [x] `package.json`, `package-lock.json` e `yarn.lock` intactos
- [x] Estado **feito**, secção **Resultado** adicionada, documento em `src/docs/Tarefas feitas/`

## Resultado

A página **Facturação** (documentos, nota de crédito, credenciais Ulemo, modo sem credenciais e regras fiscais), o **recibo** no detalhe de cada pagamento e a **factura** da cobrança em aberto estão implementados, para a academia, o secretário (só consulta e emite com `financeiro.gerir`), o encarregado e o estudante (recibo) e o FPP (facturação do Spuri). Validado com `tsc`, `eslint` (sem problemas novos) e `next build` com a fonte trocada temporariamente; **não foi visto num navegador**. Sem desvios do pedido; o recibo dos módulos que a academia paga ao Spuri fica na lista de documentos, não no detalhe do pedido.
