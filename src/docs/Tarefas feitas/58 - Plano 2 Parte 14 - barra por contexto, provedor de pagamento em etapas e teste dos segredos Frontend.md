# (feito) Tarefa 58 — Barra lateral por contexto, provedor de pagamento em etapas e teste dos segredos (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `584d003` (Tarefa 57: termos Disciplina/Cadeira)
**Junção com a Tarefa 57 (termos):** o `main` avançou durante o trabalho e a Tarefa 57 usa os mesmos números que eu tinha reservado, por isso renumerei as minhas (58 e 59; back-end 155). Os conflitos (`CLAUDE.md`, `lib/paginas.ts`, `professores/PageContent.tsx`, `AvaliacaoFinalRulesSection.tsx`) foram resolvidos mantendo **os dois lados**; tudo foi reverificado depois (`tsc`, `eslint`, 132 testes).
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório. **Nenhum arquivo a apagar, mover ou renomear.** Os arquivos do pacote são os das Tarefas 58 e 59 juntos (o `CLAUDE.md` é comum às duas).
**Ordem de deploy:** **qualquer uma em relação ao back-end.** O aviso do prefixo (`GPO_`, `REF_`) só aparece com a **Tarefa 155** do `rastreio-backend`; sem ela a etapa de credenciais valida só os campos obrigatórios e o servidor continua a recusar no fim, como hoje.

---

## Contexto

Parte 14 do Plano de Atualizações 2 (o que faltava). (1) A barra lateral passa a agrupar as páginas **por contexto** (a proposta do plano). (2) A configuração do provedor de pagamento deixa de ser 2 etapas e passa a **5** (criar), **4** (editar) e **2** na **rotação do segredo**. (3) Um teste prova que **nenhum segredo** vai para a URL nem para o armazenamento do navegador. (4) Inventário dos outros processos longos, **para você confirmar** (no plano, Parte 14).

## Decisões de design

- **A barra continua a ser derivada do manifesto** (`lib/paginas.ts`): só mudou o `item` e o `subitem` de cada página. Mudar um item de grupo é uma linha. Um grupo com **um único** subitem visível vira link direto (nome do subitem; "Listar" sozinho fica com o nome do grupo), para um estudante não ver "Notas > Notas".
- **Só se grava no clique final.** Em todas as etapas os dados ficam em memória; a revisão mostra "Preenchido (não é mostrado)" nos segredos.
- **Trocar o provedor ativo é uma escolha explícita e desligada por defeito** (caixa na revisão, só quando já existe outro provedor ativo). Se a gravação funciona e a ativação falha, as credenciais ficam e a pessoa é avisada.
- **A rotação do segredo só gera no botão final**, depois de a pessoa confirmar que tem acesso ao painel do provedor (o segredo antigo deixa de valer na hora). O segredo novo fica só em memória.
- **O prefixo é só aviso antecipado**; quem decide é o servidor.

## O que foi atualizado e onde

**9 arquivos alterados + 1 novo** (mais o `CLAUDE.md`, comum à Tarefa 59). **Arquivo comum às duas tarefas:** `src/app/(painel)/professores/PageContent.tsx` (aqui só o texto de navegação; a Tarefa 59 troca o `confirm`).

| Arquivo | O que mudou |
|---|---|
| `src/lib/paginas.ts` | Grupos por contexto: **Estudantes** (Listar, Cadastrar, Credenciais, Solicitações, Matrícula), **Professores**, **Cursos e Matérias** (mostrado como "Cursos e Disciplinas" na escola e "Cursos e Cadeiras" no superior, pelo glossário da Tarefa 57), **Turmas**, **Notas** (Notas, Categorias de nota), **Faltas** (Faltas, Limite de faltas), **Avaliações** (Avaliações Finais, Guias, Regras de avaliação), **Ano Letivo**; saiu o grupo "Gerenciamento"; regra do grupo com um único subitem |
| `src/lib/paginas.test.ts` | Testes do agrupamento (configuração no grupo do assunto; um subitem vira link direto) |
| `src/components/paineis/ProvedorPagamentoPainel.tsx` | Etapas **Provedor, O que preparar, Credenciais, Webhook, Revisão e ativação** (edição: sem a primeira); rotação do segredo em **2 etapas** (`RotacaoDoSegredo`); a célula da tabela só consulta e abre a rotação; validação do `prefixo` |
| `src/components/paineis/ProvedorPagamentoPainel.test.tsx` (novo) | Segredos fora da URL e do armazenamento; só grava no fim; prefixo errado não avança; rotação exige ciência e só gera no botão final |
| `src/types/api.ts` | `prefixo?: string` no campo de credencial do catálogo |
| `CLAUDE.md` | Regra 19 (grupos por contexto) e regra **27** (provedor em etapas e segredos só em memória; a 25 é a dos termos, da Tarefa 57, e a 26 a das caixas nativas, da Tarefa 59) |
| `src/components/avaliacoes/AvaliacoesFinaisAcademia.tsx`, `src/components/contas/ProfessoresDaTurma.tsx`, `src/components/contas/SeletorDisciplinas.tsx`, `src/components/paineis/ServicosShared.tsx`, `src/app/(painel)/professores/PageContent.tsx` | **Textos de ajuda que mandavam para a navegação antiga:** "Gerenciamento > Turmas" passa a "Turmas"; "Configurações" passa a "Avaliações > Regras de avaliação"; "Gerenciamento" passa a "Cursos e {Disciplinas ou Cadeiras}" ou ao grupo certo. Sem isto, o reagrupamento deixava instruções a apontar para menus que já não existem |

**Comportamento:** `Configurar credenciais` abre o passo a passo; "Continuar" só avança com a etapa válida (provedor escolhido; campos obrigatórios e prefixos corretos); o botão "Voltar" do navegador volta uma etapa (a etapa vai em `?etapa=`, só o nome); a revisão resume o que vai ser gravado; "Salvar" grava uma vez e mostra o segredo do webhook uma única vez.

## Validação realizada

Node 22, Vitest com jsdom, Chromium sem ecrã sobre o `next build` de produção e o back-end real (PostgreSQL 16).

```
$ npx tsc --noEmit            -> exit 0
$ npx eslint .                -> exit 0
$ npm test                    -> Test Files 26 passed (26) · Tests 132 passed (132)
$ next build                  -> exit 0   (ver a limitação abaixo)
```

- **Teste dos segredos provado por mutação:** com `localStorage.setItem("x", JSON.stringify(formData))` posto de propósito no "Salvar", o teste falha (`expected '[{"x":"{\"client_id\":...' not to contain 'segredo-do-cliente-9f8e7d'`); reposto, passa.
- **No navegador, contra o servidor real:** criar (5 etapas) e gravar sem erro; "Voltar" do navegador na etapa 3 foi à etapa 2; depois de gravar, o segredo do webhook aparece uma vez; **nenhum segredo digitado nem o gerado apareceu na URL da página, em `localStorage`, `sessionStorage` ou cookie, nem na URL de qualquer pedido** (o corpo do "Salvar" leva, claro, o que a pessoa digitou); rotação em 2 etapas e segredo novo mostrado só no fim.
- **Achado em navegador:** com identificadores sem prefixo o servidor devolveu `400` só no "Salvar". Isso motivou a Tarefa 155 e a validação por etapa.
- **Revisão visual:** a academia **superior** (painel, assinatura, subtelas, página do módulo, solicitações, provedor) em claro, escuro e celular, mais a escola na subtela de motivo, a barra recolhida, em hover e a gaveta do celular. Rolagem horizontal e erros de rede e de consola medidos em cada página: nenhum. **Vi à mão** painel, assinatura, página do módulo, subtela de motivo e o assistente do provedor; as outras subtelas de assinatura, estudantes e turmas foram capturadas e medidas, mas não as examinei uma a uma. **Não capturei** as páginas do administrador nem do estudante (a barra deles está coberta por testes).

## Falha antiga que não é desta tarefa

`next build` não consegue descarregar a fonte do Google no sandbox (sem rede para `fonts.googleapis.com`). Para validar o resto, troquei temporariamente a fonte de `layout.tsx` (reposto; o arquivo **não** está no pacote) e o `build` passou. No seu ambiente isto não se aplica.

## Como aplicar

1. **Confirme a base:** `git fetch origin && git diff --stat 584d003 origin/main`. Vazio = pode substituir.
2. **Copie** a pasta `rastreio-frontend/` por cima da raiz (nada a apagar).
3. **Verifique** (abaixo). O `yarn.lock` não muda.

## Verificação

```bash
npx tsc --noEmit && npx eslint . && npm test && npm run build
```

Esperado: tudo passa (132 testes). Depois, abra `/financas/configuracoes/provedor` → "Configurar credenciais" e percorra as etapas.

## Fora de escopo

- **Inventário dos outros processos longos (decisão sua)**, sem conversão nesta tarefa: **Facturação** (credenciais do Ulemo e regras fiscais no mesmo ecrã; 561 linhas, 14 campos) é o candidato claro, em dois fluxos de 3 etapas; o **cadastro singular de estudante** (901 linhas, 8 campos) não tem evidência de que precise; o **cadastro de academia pelo FPP** (13 campos) fica como está até a Parte 27; a **contratação em `/assinatura`** e o **Guia de Configuração** já são sequenciais.
- Os cartões e a ordem Intelize, AppyPay, PayPay: **Parte 36** (entram na etapa "O que preparar", sobre este arquivo).
- A página Encarregados (Parte 15), que entra no grupo Estudantes.
- Qualquer mudança de rota: as URLs das páginas não mudaram, só o agrupamento na barra.
- O atalho **"Gerenciamento"** do painel (`PainelDashboard.tsx`) continua: aponta para `/gerenciamento`, que redireciona para Turmas. Renomeá-lo fica para quando decidir o agrupamento da barra.

## Resultado

Publicada no `main` no commit `81c62f9` (2026-12-22), junto com a Tarefa 59. Desvios: renumerada de 57 para 58 (a Tarefa 57 do repositório é a dos termos); o grupo da barra chama-se **"Cursos e Matérias"** no manifesto para passar pelo glossário da Tarefa 57 (mostra "Cursos e Disciplinas" na escola e "Cursos e Cadeiras" no superior). **Continuam à espera da sua decisão:** a aprovação do agrupamento da barra e quais processos do inventário viram etapas (Facturação é o candidato claro).

## Checklist

- [x] ✅ Barra agrupada por contexto (proposta aplicada; aguarda a sua aprovação)
- [x] ✅ Provedor em 5 etapas (criar), 4 (editar) e rotação em 2
- [x] ✅ Teste dos segredos, provado por mutação
- [x] ✅ Validação do prefixo por etapa (com a Tarefa 155)
- [x] ✅ Inventário dos outros processos (a confirmar por você)
- [x] ✅ `tsc`, `eslint`, 132 testes e `build`; revisão visual
