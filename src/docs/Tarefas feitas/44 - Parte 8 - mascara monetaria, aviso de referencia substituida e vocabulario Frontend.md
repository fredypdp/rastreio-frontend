# Tarefa 44 — Parte 8: máscara monetária, aviso de referência substituída e vocabulário (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `ff54cec`
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** depende da **Tarefa 140 do `rastreio-backend`** só para o **aviso**: os campos `cobranca.cobrancas_substituidas` e `cobranca.aviso_substituicao` são opcionais, então, sem a 140 em produção, tudo o resto desta tarefa funciona e o aviso simplesmente não aparece (nada quebra). Com a 140 em produção e sem esta tarefa, o backend já substitui as referências antigas mas o estudante não vê o aviso. **Recomendado: 140 primeiro, 44 logo a seguir.**

Plano: Parte 8 (itens "Front-end: conferir se os formulários de preço validam 2 casas" e "revisar mensagens e textos ... para o vocabulário").

---

## Contexto

A Parte 8 do `Plano de Atualizações 1.md` valida o módulo financeiro. No front-end há três pontos, dois deles pedidos por você em 2026-11-30:

1. **Máscara monetária em todos os campos de valor/preço.** A análise encontrou 5 campos de preço sem máscara, escritos à mão (`<Input ... inputMode="decimal">`): "Valor por mês" e "Valor da taxa" do **Transporte** (preço geral e taxa), o "Valor por mês" da **rota** e "Preço por mês" e "Valor da taxa" da **Atividade**. O digitado podia ter 3 casas ou ser enorme; a validação só corria ao salvar (`lerValor`, da Tarefa 43). Os campos de **mensalidade** já usavam a máscara (`ValorKzInput`), mas a máscara aceitava dígitos sem limite e a validação do formulário só testava "maior que zero". Não existem outros campos de valor no projeto (o `Input` de `financeiroShared.tsx` perto da linha 540 é um texto de observação; o campo numérico de `SistemaConfiguracoesSection.tsx` é configuração genérica, não dinheiro).
2. **Aviso ao estudante quando a referência nova substitui outra.** Quando a academia troca de provedor e o estudante gera uma nova referência, o backend (Tarefa 140) substitui a cobrança pendente do provedor anterior e devolve o aviso. Se a referência antiga for da AppyPay, ela continua válida no banco; por isso o estudante precisa ver, junto da referência nova, que **não deve pagar pela antiga**.
3. **Vocabulário.** *Cobrança pendente* (dívida sem pagamento) e *pagamento em andamento* (pagamento já feito e à espera de confirmação) passam a ter um significado cada. Três textos da subtela de provedores ainda diziam que as cobranças do provedor anterior "continuam a ser acompanhadas até serem resolvidas", o que deixou de descrever a troca de provedor.

## O que foi atualizado e onde

**9 arquivos alterados + 1 novo.**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/lib/dinheiro.ts` (**novo**) | `MAX_VALOR_KZ` (linha 9), `lerValor` (linha 24) | Regra única de valor no front-end, espelho do validador do backend: número válido, maior que zero, no máximo 2 casas e no máximo 999999999999.99; recusa, nunca arredonda. `lerValor` veio de `ServicosShared.tsx` e ganhou um parâmetro opcional: a dica "marque Gratuito" só aparece nos serviços |
| `src/components/paineis/ServicosShared.tsx` | linha 40 | `lerValor` deixa de ser definida aqui e passa a ser reexportada de `@/lib/dinheiro` (os importadores existentes não mudam) |
| `src/components/paineis/financeiroShared.tsx` | `ValorKzInput` (linha 71; limite na linha 75) | A máscara aceita no máximo 14 dígitos (999.999.999.999,99, o teto do banco); novas props opcionais `placeholder` e `disabled` |
| `src/components/paineis/financeiroShared.tsx` | `AvisoReferenciaSubstituida` (**novo**, linha 424) | Mostra `aviso_substituicao` como alerta de atenção e lista "Não pague por: REF · <código>" para cada referência antiga ainda pagável; não mostra nada se não houve substituição |
| `src/components/paineis/financeiroNivelShared.tsx` | `validarValorEAno` (linha 277; chamada na linha 280) | A validação do valor da mensalidade usa `lerValor` (2 casas e teto), em vez de só "maior que zero" |
| `src/components/paineis/TransportePainel.tsx` | linhas 149, 165 e 248 | Os três campos de valor (preço geral, taxa, preço da rota) passam a `ValorKzInput`, com o mesmo texto de dica |
| `src/components/paineis/AtividadeFormPainel.tsx` | linhas 167 e 180 | Os dois campos de valor (preço por mês e taxa) passam a `ValorKzInput` |
| `src/components/paineis/EstudantePagamentosPainel.tsx` | resultado do pagamento, linha 430 | `AvisoReferenciaSubstituida` no topo do resultado, junto da referência nova |
| `src/components/paineis/ServicoExtraPagamento.tsx` | linha 10 | O mesmo aviso no pagamento de serviços (taxa de inscrição e obrigações) |
| `src/components/paineis/ProvedorPagamentoPainel.tsx` | linhas 339, 397 e 451 | Textos da troca de provedor revistos: a cobrança pendente do provedor anterior é substituída quando o pagador gerar uma nova referência (ele é avisado para não pagar pela antiga); um pagamento em andamento nunca é substituído |
| `src/types/api.ts` | `ChargeResult` (linha 1825), `CobrancaSubstituida` (**novo**, linha 1829), comentários nas linhas 1650 e 1686 | Campos opcionais `cobrancas_substituidas` e `aviso_substituicao`; comentários passam ao vocabulário "pendentes" |

**Comportamento resultante, em linguagem simples.**
- Academia/admin, ao definir um preço de Transporte ou de Atividade, vê o campo formatado em Kz ("5.000,00") e só consegue digitar até 14 dígitos; o valor guardado continua sendo o número ("5000.00") que o backend espera. Ao editar um serviço existente, o preço já salvo aparece formatado.
- Na mensalidade a máscara já existia; agora também não passa do teto e o formulário recusa valor acima dele com mensagem clara.
- Estudante (e encarregado, que paga como ele) que gera uma nova referência depois de a academia trocar de provedor vê, em destaque, "Esta nova referência substitui a anterior. Não pague pela referência antiga: use apenas a nova..." e, se a antiga for da AppyPay, a lista "Não pague por: REF · <código>". Se a antiga foi fechada no provedor (PayPay), o aviso diz que ela já não pode ser paga.
- Se já havia um pagamento em andamento, o backend recusa a nova referência com a mensagem "há um pagamento em andamento para esta dívida; aguarde a confirmação antes de gerar outra referência"; o painel já mostra a mensagem do backend e não precisou de mudança.

## Validação realizada

Ambiente: Node 22.23.5, npm 10.9.9, `npm ci` (797 pacotes).

- **Baseline de `main` @ `ff54cec`:** `npx tsc --noEmit` sem erros. `npx eslint .` com **6 problemas antigos (2 erros, 4 avisos)**: erros em `src/app/(full-width-pages)/verificar-email/[token]/page.tsx:29:7` e `src/components/calendar/Calendar.tsx:102:13`; avisos em `src/app/(painel)/estudantes/cadastrar/SelecaoContextoMassa.tsx` (linhas 80 e 115, diretiva `eslint-disable` sem uso) e `src/layout/AppSidebar.tsx` (linha 180, diretiva sem uso; linha 182, dependência `closeMobileSidebar` em falta).
- **Num clone novo de `main` com a pasta copiada por cima:** `tsc --noEmit` sem erros; `eslint .` com os **mesmos 6 problemas**, nos mesmos arquivos e linhas (nenhum novo).
- **Lógica executada de verdade** (script com `node --experimental-strip-types`, importando `src/lib/dinheiro.ts`): `lerValor` aceita "15", "15,50", "15.5", "19.99", "0,10", "45000.00" e 999999999999.99; recusa "15.999", "0", "0,00", "-5", "abc", "", "1e3", "1000000000000" e "15,"; a dica do Gratuito aparece só nos serviços. As expressões da máscara (copiadas de `ValorKzInput`) dão: 1999 → 19,99; 10 → 0,10; 14 dígitos → 999.999.999.999,99; o 15.º dígito é ignorado; e o máximo da máscara é aceito pela regra. Resultado: `TUDO OK`.
- **`next build`:** falha só ao baixar a fonte `Outfit` de `fonts.googleapis.com` (sem rede no ambiente de validação); não é erro de código.
- **Não verificado em navegador:** a parte visual (aparência do aviso, comportamento do cursor na máscara) não foi vista; a máscara reutilizada é a mesma já em produção nas telas de mensalidade.

## Como aplicar

1. **Confirme que a base não mudou:** `git diff --stat ff54cec HEAD -- src/components/paineis/AtividadeFormPainel.tsx src/components/paineis/EstudantePagamentosPainel.tsx src/components/paineis/ProvedorPagamentoPainel.tsx src/components/paineis/ServicoExtraPagamento.tsx src/components/paineis/ServicosShared.tsx src/components/paineis/TransportePainel.tsx src/components/paineis/financeiroNivelShared.tsx src/components/paineis/financeiroShared.tsx src/types/api.ts`. Vazio = pode substituir.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
3. **Verifique** (abaixo).
4. **Marque como feito** (abaixo).

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

Esperado: `tsc` sem erros; `eslint` com exatamente os 6 problemas antigos listados acima. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte essa alteração.

## Fora de escopo

- **Aviso antes de gerar a referência.** O backend só sabe que existe uma referência antiga no momento de gerar a nova, então o aviso aparece junto da referência nova, não antes do clique. Avisar antes exigiria uma rota de consulta nova (não faz parte da Tarefa 140).
- Listagens de cobranças do estudante e da academia não mostram as referências substituídas como um aviso próprio (a cobrança substituída aparece como cancelada, como qualquer outra).
- Qualquer mudança de regra de preço: esta tarefa só valida e formata.
- Teste de interface em navegador.
- A Tarefa 140 do `rastreio-backend` cobre a regra (validador único, reserva de dívida, troca de provedor, pagamento tardio).

## Marcar como feito

1. `**Estado:** feito`, `(feito)` no título.
2. Secção **Resultado** no fim: um parágrafo curto do que foi efetivamente feito e qualquer desvio.
3. Mover para `src/docs/Tarefas feitas/`, mesmo nome.

## Checklist

- [ ] Base conferida
- [ ] Pasta copiada por inteiro (9 alterados, 1 novo)
- [ ] `npx tsc --noEmit` sem erros
- [ ] `npx eslint .` sem problemas novos
- [ ] `package.json`, `package-lock.json` e `yarn.lock` intactos
- [ ] Estado trocado para **feito**, secção **Resultado** adicionada, documento movido para `src/docs/Tarefas feitas/`
