# (feito) Tarefa 54 — Manifesto único de páginas, estados do módulo, passo a passo e testes automatizados (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `87ac444`
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** deve ir para produção **antes** da Tarefa 151 do `rastreio-backend`. Sem a Tarefa 151 em produção o front-end continua correto: o campo `situacao` não existe, então "inativo" vale "em consulta" e nada é escondido. Com a 151 em produção e este front-end antigo, uma academia que nunca usou um módulo recebe 403 nas telas dele.

---

## Contexto

Partes **14** e **29** do Plano de Atualizações 2, lado do front-end. A barra lateral, o `RouteGuard`, a rota inicial e as regras do secretário viviam em quatro lugares que podiam divergir; faltava um estado "oculto" para módulo nunca usado; o formulário do provedor de pagamento era longo demais; e o front-end não tinha testes automatizados. A Parte 29 junta as pendências da Tarefa 53 que não dependem de navegador.

## Decisões de design

- **Um manifesto** (`src/lib/paginas.ts`) com uma entrada por `page.tsx`; barra, guard, módulo da rota, rota inicial e regras do secretário são **derivados** dele. Entradas-pai sem página (`/financas`, `/servicos-extras`) existem só para as filhas herdarem módulo e permissão.
- **Comportamento preservado.** Antes de apagar as regras antigas comparei, com um teste temporário, as regras novas e as antigas: módulo da página, permissão do secretário, "secretário pode abrir", o guard (onde havia entrada) e a **barra lateral em 29 perfis** (3 papéis de administrador; para cada um dos 4 tipos de academia — superior, fundamental, mista e média — a conta da academia, o secretário com todas, nenhuma e poucas permissões, o estudante e o encarregado com educando; mais professor e encarregado sem educando; com e sem ambiente de teste). Idêntico, exceto as correções abaixo. O teste temporário foi apagado.
- **Correções de divergências antigas** (achadas pelo teste "nenhum item da barra leva a um bloqueio do guard"):
  1. o `RouteGuard` não passava o tipo real nem as permissões, então o secretário só era barrado pela barra lateral;
  2. "Matérias Disciplinares" não exigia permissão do secretário;
  3. "Configurações > Segurança" aparecia para professor e encarregado e o guard os redirecionava;
  4. "Personalizar" aparecia para o encarregado com educando e o guard o recusava;
  5. 15 páginas sem entrada no guard caíam em "qualquer autenticado" (`/administradores`, `/auditoria`, `/estudantes/cadastrar`, `/gerenciamento/materias`, `/gerenciamento/sumarios`, `/modulos/precos`, `/modulos/pagamentos-manuais`, `/assinatura/*` e outras) e agora têm dono.
  Também saiu a entrada `/dev/seed`, que não tem página.
- **Estados do módulo:** `situacao` (`ativo`, `consulta`, `oculto`) vem do servidor. `oculto`: a página some da barra (exceto para o administrador) e, pelo endereço direto, `BloqueioDeAcoes` mostra o bloqueio genérico com o botão da assinatura (só para quem pode contratar). Sem `situacao`, carregando ou em erro: nada é escondido.
- **`Assistente`:** componente único de passo a passo, controlado; a etapa vive na URL (`?etapa=`) para o "voltar" do navegador voltar uma etapa. Quem recarrega a página perde o formulário (os dados ficam só em memória, por segurança) e o parâmetro é limpo.
- **Contrato de permissões:** `src/lib/permissoes-contrato.json` é a cópia de `docs/Contratos/permissoes-do-secretario.json` do back-end (Tarefa 151); um teste reprova permissão citada que não exista nele.
- **Vitest** com jsdom, `npm test`. `yarn.lock` **não** foi alterado (rode `yarn install` se usa yarn).

## O que foi atualizado e onde

**20 arquivos alterados + 16 novos** (além deste documento).

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/lib/paginas.ts` (**novo**) | — | manifesto, `montarBarra`, `visivelNaBarra`, herança de regras, rota inicial |
| `src/lib/permissoes-contrato.json` (**novo**) | — | contrato gerado do back-end |
| `src/lib/paginas.test.ts` (**novo**) | — | 30 testes-guarda do manifesto, da barra × guard, dos estados do módulo |
| `src/lib/route-guards.ts` | `ROUTE_PERMISSIONS`, `checkRoutePermission`, `getRouteInfo` | derivados do manifesto; regra do encarregado e do secretário vêm dele |
| `src/lib/perfil-efetivo-regras.ts`, `src/lib/perfil-efetivo.ts` | — | só repassam funções do manifesto; saíram as tabelas antigas |
| `src/lib/modulos/rotas.ts` | `moduloDaRota` | usa o manifesto; saiu a tabela antiga |
| `src/layout/AppSidebar.tsx` | início; `filteredNavItems` | itens e filtro derivados do manifesto; só desenha |
| `src/components/guards/RouteGuard.tsx` | `checkRoutePermission` | passa tipo real e permissões |
| `src/types/modulos.ts` | `EstadoModulo`, `SituacaoDoModulo` | campo `situacao` (opcional) |
| `src/context/ModulosContext.tsx` | contexto | `situacaoDoModulo(modulo)` |
| `src/components/modulos/ModuloOcultoBloqueio.tsx` (**novo**) | — | bloqueio genérico do módulo oculto |
| `src/components/modulos/BloqueioDeAcoes.tsx`, `AvisoModuloInativo.tsx` | — | oculto substitui a página; o aviso do topo não aparece |
| `src/components/common/Assistente.tsx` (**novo**) | — | passo a passo e `useEtapaNaUrl` |
| `src/components/paineis/ProvedorPagamentoPainel.tsx` | formulário de credenciais | em 2 etapas: credenciais; webhook e confirmação |
| `src/app/(painel)/financas/configuracoes/provedor/page.tsx` | — | `Suspense` (o assistente lê a URL) |
| `src/lib/modulos/recursos.ts` (**novo**) | — | `ehRecursoIndisponivel` e o aviso do reenvio de credenciais |
| `src/app/(painel)/estudantes/PageContent.tsx` | reenvio de credenciais | aviso próprio na demonstração (403 `recurso_indisponivel`) |
| `src/components/academia/AcademiaCadastroForm.tsx` | validação do telefone; payload | telefone opcional no cadastro pelo FPP; obrigatório no pedido independente |
| `src/app/(painel)/academias/cadastrar/PageContent.tsx` | nota e aviso de credenciais | senha temporária por e-mail (não SMS); telefone opcional |
| `src/app/(painel)/secretarios/PageContent.tsx` | subtela; `salvar` | título e Voltar da subtela; erro no modo escuro; telefone validado |
| `src/lib/api/services.ts` | comentário do cadastro independente | texto atualizado |
| testes (**novos**) | `Assistente`, `BotaoVoltar`, `Subtela`, `CaixaDeSelecao`, `PermissoesPicker`, `SeletorDisciplinas`, `BloqueioDeAcoes`, `recursos` | 30 testes além dos 30 do manifesto |
| `vitest.config.mts`, `vitest.setup.ts` (**novos**), `package.json`, `package-lock.json` | — | Vitest, jsdom, Testing Library; scripts `test` e `test:watch` |
| `CLAUDE.md` | mapa, regras 2, 3, 13, 19, 19b, 19c, validação | manifesto, estados do módulo, assistente, `npm test` |

**Comportamento resultante.** Cada perfil vê a mesma barra de antes, com as correções acima. Módulo oculto: some da barra e o endereço direto mostra "Serviço indisponível". Cadastro de academia pelo FPP: telefone opcional. Formulário do provedor: duas etapas, com Voltar e Continuar.

## Validação realizada

Ambiente: Node 22, sem navegador, sem back-end.

- Baseline de `main` (`87ac444`): `tsc` sem erros; `eslint` com **2 erros e 4 avisos** (`verificar-email/[token]/page.tsx` set-state-in-effect; `estudantes/cadastrar/SelecaoContextoMassa.tsx` duas linhas; `calendar/Calendar.tsx` purity; `layout/AppSidebar.tsx` exhaustive-deps).
- Com a mudança: `npx tsc --noEmit` **sem erros**; `npx eslint .` com **2 erros e 4 avisos**, os mesmos (os de `AppSidebar.tsx` apenas mudaram de linha).
- `npm test`: **9 arquivos, 60 testes, todos passam**.
- `next build`: só passou em modo webpack e com o Google Fonts simulado (`NEXT_FONT_GOOGLE_MOCKED_RESPONSES`), porque o ambiente não alcança `fonts.googleapis.com`; 84 páginas geradas. É limitação de rede do ambiente, não erro de código.
- **Não feito:** revisão visual em navegador (claro, escuro, celular), o fluxo do assistente no navegador e o front-end contra o back-end real. A Parte 29 continua pendente nesses pontos.

## Como aplicar

1. **Confirme que a base não mudou:** `git diff --stat 87ac444 HEAD -- src CLAUDE.md package.json package-lock.json`. Vazio = pode substituir.
2. **Copie** a pasta `rastreio-frontend/` para a raiz, mantendo os caminhos.
3. `npm install` (instala o Vitest) e **verifique**.
4. Se usa yarn: `yarn install` para atualizar o `yarn.lock`.
5. Deploy **antes** da Tarefa 151 do `rastreio-backend`.

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
npm test
```

Esperado: `tsc` sem erros; `eslint` com os 2 erros e 4 avisos antigos e nenhum novo; 60 testes passando. Aqui o `package.json` e o `package-lock.json` **mudam de propósito** (Vitest).

## Fora de escopo

- **Parte 14 incompleta:** inventário e conversão de outros processos longos para o `Assistente` (Facturação, Guia de Configuração, contratação, cadastro por solicitação); o provedor ainda tem 2 etapas, não as 5 sugeridas; a proposta de agrupar a barra por contexto (a aprovar); o teste que prova que nenhum segredo vai para a URL ou para o armazenamento do navegador.
- **Parte 29 incompleta:** revisão visual; teste com o back-end real; a decisão sobre confirmar "cancelar pedido"; trocar os 5 `window.confirm` nativos (transporte, atividades, inscrições de serviço, facturação, reenvio de credenciais) pela janela de confirmação do sistema; testes das páginas de assinatura; o campo do PDF e `documento_nif_status` (Parte 27).
- **Parte 30** (demonstração gratuita só para quem não tem plano pago em curso): só registrada no plano.
- Back-end: Tarefa 151 do `rastreio-backend`.

## Resultado

Manifesto único de páginas com barra, guard e regras derivados dele (comportamento idêntico em 29 perfis, mais 5 correções de divergências antigas), estados do módulo (ativo, consulta, oculto) com bloqueio genérico, componente `Assistente` aplicado ao formulário de credenciais do provedor, itens de tela da Parte 29 e Vitest com 60 testes. Desvios: o provedor ficou em 2 etapas; revisão visual não feita.
