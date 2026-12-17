# (feito) Tarefa 53 — Frontend: subtelas no lugar de modais, botão Voltar único, assinatura em subtelas, módulos, navegação por módulos, professor por disciplina e cadastro de academia (frontend)

**Estado:** feito (**com pendências registradas na Parte 13 do Plano de Atualizações 2**: leia "O que NÃO está feito ou não foi verificado")
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `165a8b9` (Tarefa 52)
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** **depois da Tarefa 150 do `rastreio-backend`** (e da 148 e da 149, que já estão em `main`). Sem a 150: o cadastro de professor sem disciplina não é recusado pelo servidor, e o cadastro independente de academia não aceita a senha.

---

## Contexto

Última entrega do pedido de urgência da demonstração gratuita. Por pedido do dono do produto, **entrego o que está feito e deixo o que falta documentado** (Parte 13 do Plano de Atualizações 2, no repositório do back-end).

Respostas às suas correções:

1. **Cadastro independente de academia com senha:** corrigido no back-end (Tarefa 150) e aqui: a página `/cadastro-academia` pede a senha de quem se cadastra.
2. **Texto desatualizado em `MinhaAssinaturaPainel.tsx`:** corrigido. O cartão da demonstração agora diz que dá para cadastrar estudantes e encarregados (até 500), que as credenciais deles não são enviadas e ficam pendentes até contratar a Gestão Académica, e que as de secretários e professores vão por e-mail. Os números (15 dias, 500) saem de `lib/modulos/demonstracao.ts`.
3. **"Rota oculta" = oculta no frontend:** a página `/cadastro-academia` não tem link em menu, landing nem sitemap, e sai dos buscadores (`noindex`). O endereço é enviado direto aos clientes.
4. **Documento do NIF:** registrado como **Parte 11** do Plano de Atualizações 2 (remoção total do suporte a upload e armazenamento; o NIF fica só como código). Por isso **não construí** o aviso "anexação do documento NIF pendente" no frontend.

## O que foi feito

| Pedido | Resultado |
| --- | --- |
| Reordenar e atualizar o Guia de Configuração; guia de avaliação final | Feito na Tarefa 52. Aqui o guia foi ajustado ao **arquivo único** (um novo envio substitui; sem lista de versões) |
| Cadastro de estudantes na demonstração e credenciais | Feito na Tarefa 52 (página Estudantes > Credenciais) |
| Cadastro de professor com disciplinas; vínculo de turma na gestão de turma | **Feito.** Página Professores nova: cadastro em subtela com **disciplinas obrigatórias** (matéria + ano, caixas de seleção em cartão), gestão de disciplinas numa subtela, sem vínculo de turma. Em Gerenciamento > Turmas, a subtela da turma ganhou **Professores da turma** (por matéria, só candidatos que têm a disciplina) |
| Cadastro de academia por solicitação → aprovação | **Feito.** Página pública `/cadastro-academia` (com senha) e, para o administrador, Academias > **Solicitações de cadastro** (aprovar, reprovar com motivo em subtela, baixar o documento) |
| Barra lateral e navegação por módulos | **Feito.** A barra lateral tem seções (Geral, Gestão Académica, Finanças, Facturação, Serviços, Comunicação, Administração) e o breadcrumb mostra o módulo da página |
| `/assinatura` melhorada, títulos "Assinatura — Módulo de {nome}", cartões clicáveis | **Feito.** O cartão inteiro de cada módulo é o link; título da página e da aba corrigidos |
| Subtelas: regras de cobrança, excedente, histórico, pedidos | **Feito.** Quatro botões na tela de assinatura levam a `/assinatura/regras-de-cobranca`, `/excedente`, `/historico` e `/pedidos`; saíram da tela principal. A explicação das regras não tem preços nem detalhe técnico |
| Subtela do módulo mostra os recursos | **Feito** (texto da landing, fonte única) |
| Gerenciamento dos módulos em `/modulos` | **Feito.** `/modulos`, `/modulos/precos` e `/modulos/pagamentos-manuais` (admin). Os endereços antigos de Configurações redirecionam |
| Desativar anulação/cancelamento de cobrança + aviso | **Feito.** Cartões de Gestão de cobranças e botão "Cancelar" da tabela sem clique, com o aviso "estamos revendo as melhores regras". As três páginas de ação, abertas pela URL, só mostram o aviso. Reativar = `ACOES_DE_COBRANCA_ATIVAS = true` (`lib/regras-em-revisao.ts`). Pendência registrada como **Parte 12** do Plano 2 |
| Botão "voltar" de subtela sempre no modelo da imagem | **Feito.** Um componente único (`BotaoVoltar`); substituí todas as variantes que achei (cerca de 30 pontos). Rodapés de formulário passaram a "Cancelar" |
| Nenhum formulário em modal/pop-up | **Feito com um critério explícito:** os **21 modais de formulário** viraram subtelas, mais 2 diálogos feitos à mão no módulo financeiro. Ver "Modais que sobraram" |
| Cadastro de professores e secretários em subtela; melhorar checkbox | **Feito.** Subtelas; novas **caixas de seleção em cartão** e seletor de permissões agrupado (marcar o grupo, "todas", "gerir" trava "ver") |

### Como a subtela funciona

Uma subtela **ocupa o lugar do conteúdo da página**: a lista fica escondida **sem ser desmontada** (filtros, página e seleção continuam ao voltar), e a subtela mostra o botão "Voltar" padrão. Esc também volta. Fora do layout do painel ela aparece no próprio lugar. A troca nos 21 formulários foi direta: o componente tem a API do `Modal`.

### Modais que sobraram (decisão sua se quiser trocar)

Ficaram como modal só: **confirmações sem campo** ("tem certeza?"), janelas de **progresso e resultado** de operações em lote (cursos, matérias, turmas, academias) e de **consulta** (histórico de preços, membros de atividade). Estão listadas na Parte 13 do Plano 2.

## O que foi atualizado e onde

**59 arquivos alterados + 30 novos** (inclui este documento). Os principais:

| Arquivo | O que mudou |
| --- | --- |
| `src/components/common/BotaoVoltar.tsx` (**novo**) | O botão "← Voltar para X" no modelo da imagem, `href` ou `onClick` |
| `src/context/SubtelaContext.tsx`, `src/components/ui/subtela/index.tsx` (**novos**), `src/app/(painel)/layout.tsx` | Subtelas: contexto, anfitrião no layout, conteúdo da página escondido enquanto há subtela |
| 21 arquivos com formulário em modal (por exemplo `professores`, `secretarios`, `administradores`, `academias`, `estudantes`, `perfil`, `encarregado`, `Calendar`, `NotasAcademia`, `FaltasAcademia`, `FacturacaoPainel`, `ModulosPrecosPainel`, `PagamentosManuaisPainel`, `TransportePainel`, `TrocarEncarregadoModal`, `financeiroShared`) | `<Modal>` de formulário trocado por `<Subtela>` |
| Cerca de 30 pontos com botão "Voltar" (`TurmasPainel`, `Notas*`, `Faltas*`, `estudantes`, `solicitacoes`, `financeiro*`, `Mensalidade*`, `ProvedorPagamentoPainel`, ...) | Trocados por `BotaoVoltar`; rodapés de formulário passam a "Cancelar" |
| `src/layout/AppSidebar.tsx` | Seções por módulo (`SECAO_DO_ITEM`), item **Módulos** (admin), "Solicitações de cadastro" em Academias, índice global do submenu |
| `src/components/common/PageBreadCrumb.tsx` | Mostra o módulo da página |
| `src/components/paineis/MinhaAssinaturaPainel.tsx` | Reescrito: cartões clicáveis, botões das subtelas, texto da demonstração corrigido |
| `src/components/paineis/assinatura/*` (**novos**) | `AssinaturaTela` (dados e esqueleto), `AssinaturaExcedentePainel`, `AssinaturaHistoricoPainel`, `AssinaturaPedidosPainel`, `RegrasDeCobrancaPainel` |
| `src/app/(painel)/assinatura/{excedente,historico,pedidos,regras-de-cobranca}/page.tsx` (**novos**) e `[modulo]/page.tsx` | Rotas das subtelas e título dinâmico da aba |
| `src/components/paineis/ModuloAssinaturaPainel.tsx` | Título "Assinatura — Módulo de {nome}", voltar padrão, recursos do módulo |
| `src/data/modulos-recursos.ts`, `src/lib/modulos/demonstracao.ts` (**novos**) | Recursos de cada módulo (da landing); números da demonstração |
| `src/app/(painel)/modulos/**` (**novos**), `src/components/paineis/ModulosGerenciamentoPainel.tsx` (**novo**), `configuracoes/modulos-precos` e `pagamentos-manuais` | Gerenciamento dos módulos em `/modulos`; endereços antigos redirecionam |
| `src/lib/regras-em-revisao.ts`, `AvisoRegrasEmRevisao.tsx` (**novos**), `financeiroShared.tsx`, `GestaoCobrancasPainel.tsx`, três `page.tsx` de `financas/gestao-cobrancas/*` | Ações de cobrança desativadas com aviso |
| `src/app/(painel)/professores/PageContent.tsx` | Reescrita: disciplinas, subtelas, sem vínculo de turma |
| `src/components/contas/SeletorDisciplinas.tsx`, `ProfessoresDaTurma.tsx`, `form/input/CaixaDeSelecao.tsx`, `lib/anos-academicos.ts` (**novos**); `PermissoesPicker.tsx`, `TurmasPainel.tsx` | Seletor de disciplinas, professores da turma, caixa em cartão, permissões do secretário |
| `src/types/contas.ts`, `src/lib/api/contas-service.ts`, `src/lib/api/index.ts` | Tipos e serviços: disciplinas e professores da turma; `atribuirVinculo` e `reatribuirVinculo` saíram |
| `src/app/(full-width-pages)/cadastro-academia/` (**novo**), `src/types/api.ts`, `AcademiaCadastroForm.tsx` | Cadastro independente com senha; tipo da resposta (solicitação) |
| `src/app/(painel)/academias/solicitacoes-cadastro/` (**novo**), `src/lib/api/solicitacoes-cadastro-service.ts` (**novo**) | Solicitações de cadastro para o administrador |
| `GuiaAvaliacaoFinalAcademia.tsx`, `avaliacoes/guias-avaliacao-final/PageContent.tsx`, `useAcademiaConfiguracaoStatus.ts` | Guia de avaliação final em arquivo único |
| `src/lib/route-guards.ts` | `/modulos`, `/cadastro-academia` (público), `/academias/solicitacoes-cadastro` |
| `CLAUDE.md` | Regras 17 a 23 |

## Validação realizada

Ambiente: Node 22; dependências instaladas com `npm ci` (`yarn.lock` restaurado). **O repositório não tem testes automatizados**; os testes abaixo rodaram **fora do repositório** e **não** estão na entrega (a Parte 13 pede trazê-los).

- `npx tsc --noEmit` → sem erros.
- `npx eslint .` (JSON, comparado com `main`): **as mesmas 6 mensagens antigas** (2 erros e 4 avisos), nenhuma nova; 402 arquivos analisados.
- **Build de produção (`next build`)**: compila e gera as páginas. A fonte do Google não carrega neste ambiente sem rede, então o build rodou com a fonte substituída por um stub **só durante a validação** (o `layout.tsx` entregue não foi alterado). Conferi no resultado que as rotas novas existem: `/cadastro-academia`, `/assinatura/{excedente,historico,pedidos,regras-de-cobranca}`, `/academias/solicitacoes-cadastro`, `/modulos/**`, `/professores`, e as antigas de Configurações (que redirecionam).
- **30 verificações de interface** (jsdom, renderização e cliques reais): `BotaoVoltar` (link e botão, estilo do modelo); rótulo do ano; recursos dos 5 módulos; ações de cobrança desativadas; aviso; página de regras (cita 500 estudantes e 15 dias, sem valores em Kz); `SeletorDisciplinas` (3 caixas; matéria inativa fora; curso exibido; "já tem" marcada e bloqueada; marcar e desmarcar); `PermissoesPicker` (marcar "gerir" marca "ver" e o trava; "todas"; "marcar o grupo"); **subtela** (esconde a lista sem desmontar, mostra "Voltar para professores", **nenhum `role="dialog"`**, Voltar e Esc fecham e a lista reaparece).
- **Rotas do frontend contra o servidor:** conferi que cada rota usada pelo frontend novo existe no `main.go` do back-end (14 de 14).

### O que NÃO está feito ou não foi verificado (Parte 13 do Plano de Atualizações 2)

- **Nenhuma tela foi aberta num navegador.** Espaçamentos, **modo escuro**, **celular**, a barra lateral por seções (recolhida, em hover, no celular) e o comportamento da rolagem ao abrir e fechar subtelas **precisam da sua revisão visual** antes do deploy.
- **Não rodei o frontend contra o back-end real**, só conferi as rotas.
- **Sidebar, páginas de assinatura e de solicitações** foram validadas por tipos, lint e build, não por teste de interface (só os componentes listados acima).
- **Modais que sobraram** (acima): decidir se alguma vira subtela; e conferir se algum formulário usa outro tipo de janela que o levantamento não pegou.
- **`AcademiaCadastroForm`** (cadastro pelo FPP): o telefone continua obrigatório na tela e o campo do PDF continua lá (a Parte 11 o remove).
- **"Reenviar credenciais"** nas telas de estudante: na demonstração mostra o erro genérico do servidor (falta um aviso próprio).
- **Cancelar pedido de módulo** em Assinatura ficou **ativo** (entendi como o pedido da própria academia, não como cobrança de estudante): confirmar.
- **Formulário de secretário:** só ganhou subtela e o novo seletor de permissões; a tela inteira não foi revista.
- **Varredura de textos** que ainda falem de "cadastro público desabilitado".
- **Testes automatizados no repositório.**

## Como aplicar

1. **Confirme que a base não mudou:** `git fetch origin && git diff --stat 165a8b9 origin/main`. Vazio = pode substituir; se aparecer algum arquivo, ele mudou depois da base — não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório. **Nenhum arquivo a apagar, mover ou renomear** (as páginas antigas de Configurações continuam, agora só com redirecionamento).
3. **Verifique** (abaixo) e faça o deploy **depois** da Tarefa 150 do back-end.

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

Esperado: `tsc` sem erros; `eslint` com exatamente as 6 mensagens antigas. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte (`git checkout yarn.lock package-lock.json`). O `next build` exige acesso ao Google Fonts (só falha em ambiente sem rede).

## Fora de escopo

Tudo o que está em "O que NÃO está feito ou não foi verificado" (Parte 13 do Plano 2); a remoção do documento de NIF (Parte 11); as regras novas de anulação e cancelamento (Parte 12); e a Parte 3 do Plano 2 (remover a configuração de avaliação final, com as páginas antigas `/configuracoes/regras-avaliacao-final` e `/configuracoes/categorias-nota`, que continuam existindo).

## Marcar como feito

Já feito: este documento nasce em `src/docs/Tarefas feitas/` com `Estado: feito`.

## Resultado

O painel passou a usar subtelas em vez de modais para formulários, com um único botão "Voltar"; a assinatura ficou em subtelas com cartões clicáveis, recursos por módulo e regras de cobrança explicadas; o gerenciamento de módulos foi para `/modulos`; a barra lateral e o breadcrumb seguem os módulos; o professor tem disciplinas e é ligado à turma na gestão de turma; o cadastro independente de academia (com senha, sem link na plataforma) e as solicitações de cadastro para o administrador existem. As ações de cobrança ficaram desativadas com aviso. Desvios do pedido: a lista de pendências da Parte 13; nada foi visto num navegador.

## Checklist

- [ ] Base conferida
- [ ] Pasta copiada por inteiro (59 alterados + 30 novos, contando este documento)
- [ ] `npx tsc --noEmit` sem erros
- [ ] `npx eslint .` sem problemas novos (só as 6 mensagens antigas)
- [ ] `package.json`, `package-lock.json` e `yarn.lock` intactos
- [ ] Tarefa 150 do `rastreio-backend` já em produção
- [ ] Revisão visual feita (claro, escuro, celular)
