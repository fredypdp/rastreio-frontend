# (feito) Tarefa 73 — Ciclo do secretário, navegação, provedores, datas e seletores (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `904dad1` (Tarefa 72)
**Entrega:** arquivos completos e atualizados, com os mesmos caminhos do repositório
**Ordem de deploy:** qualquer ordem em relação à Tarefa 168 do `rastreio-backend`; recomendado back-end primeiro.

---

## Contexto e causa raiz

O secretário com muitas permissões não abria nenhuma página: `/meu-perfil` era pedido sem parar. O layout guardava o perfil inteiro num cookie `user` e, se não o encontrava, buscava-o e recarregava a página. O navegador **descarta em silêncio** um cookie acima de 4096 bytes. Desde a Parte 46 o perfil traz `permissoes_detalhes`: o cookie do secretário passa do limite por volta de 12 permissões (cerca de 9 KB com as 29). Reproduzido num Chromium real com o back-end real: com todas as permissões, "Espere um pouco..." sem fim.

## Decisões de design

- O perfil sai do cookie e o recarregamento desaparece: não há tentativas para limitar.
- A página abre logo; o conteúdo só é montado quando se sabe o tipo e as permissões. A cópia local serve para abrir já; quem autoriza é sempre o servidor.
- A regra 4 do `CLAUDE.md` mudou: enquanto os módulos carregam, a página de um módulo mostra esqueleto (antes mostrava-se e só depois era trocada). Em erro, continua a não bloquear.
- Na página de testes, o `Sel` passa a desenhar o `SearchableSelect`.

## O que foi atualizado e onde

| Arquivo | O que mudou |
| --- | --- |
| `src/lib/sessao/perfil-store.ts` (**novo**) | Fonte única do perfil: um pedido por carregamento, sem recarregar a página |
| `src/lib/sessao/perfil-armazenado.ts` (**novo**) | Cópia local presa ao token e ao educando (fora de cookies) |
| `src/hooks/useUserCookie.ts` | Passa a ler a loja (o nome ficou, por histórico) |
| `src/app/(painel)/layout.tsx` | Sai o `window.location.reload()` e o ecrã de espera; o guard protege só o conteúdo |
| `src/app/(painel)/layout.test.tsx` (**novo**) | Regressão do ciclo, abertura imediata e todas as rotas do manifesto com cinco conjuntos de permissões |
| `src/app/(painel)/loading.tsx` (**novo**) | Esqueleto também nas rotas dinâmicas |
| `src/components/guards/RouteGuard.tsx` | Esqueleto, erro com "Tentar novamente" e redirecionamento, só na área de conteúdo |
| `src/components/common/EsqueletoDaPagina.tsx` (**novo**) | Esqueleto comum |
| `src/context/ModulosContext.tsx` | "carregando" até o servidor responder uma vez |
| `src/components/modulos/BloqueioDeAcoes.tsx` | Página de módulo mostra esqueleto até haver resposta |
| `src/layout/AppSidebar.tsx` | Itens de módulo só entram depois da resposta |
| `src/components/dashboard/PainelDashboard.tsx` | O secretário só pede e vê o que a permissão cobre |
| `src/hooks/useAcademiaConfiguracaoStatus.ts` | O secretário não consulta o guia (ficava a carregar) |
| `src/components/paineis/ProvedorPagamentoPainel.tsx` | Sem seletor de contexto; duas secções para o administrador; subtela por provedor |
| `src/components/paineis/CredenciaisDasInstituicoes.tsx` (**novo**) | Lista paginada e consulta das credenciais, sem segredos |
| `src/components/paineis/AdesaoAoProvedor.tsx` | Cartões iguais aos passos, "0,4%", sem legendas; requisitos em lista |
| `src/components/form/DatePicker.tsx` (**novo**) | Campo único de data (Parte 42) |
| `src/components/form/SearchableSelect.tsx` | Seletor único, com busca no servidor (Parte 43) |
| `src/components/ui/subtela/index.tsx` | O `Escape` de um menu aberto não fecha a subtela |
| `src/components/ui/modal/index.tsx` | O mesmo no diálogo |
| `src/lib/termo-instituicao.test.ts` (**novo**) | Guarda do termo |
| `src/lib/campos.guarda.test.ts` (**novo**) | Guarda das datas e dos seletores |
| `package.json` | Entram KendoReact e CLDR; saem flatpickr, MUI, emotion, dayjs e FullCalendar |
| `yarn.lock` | Regerado; estava desatualizado face ao `package.json` |

Apagados:

- `src/components/calendar/Calendar.tsx`
- `src/components/form/BirthDatePicker.tsx`
- `src/components/form/MultiSelect.tsx`
- `src/components/form/Select.tsx`
- `src/components/form/date-picker.tsx`
- `src/components/form/form-elements/CheckboxComponents.tsx`
- `src/components/form/form-elements/DefaultInputs.tsx`
- `src/components/form/form-elements/DropZone.tsx`
- `src/components/form/form-elements/FileInputExample.tsx`
- `src/components/form/form-elements/InputGroup.tsx`
- `src/components/form/form-elements/InputStates.tsx`
- `src/components/form/form-elements/RadioButtons.tsx`
- `src/components/form/form-elements/SelectInputs.tsx`
- `src/components/form/form-elements/TextAreaInput.tsx`
- `src/components/form/form-elements/ToggleSwitch.tsx`
- `src/components/form/group-input/PhoneInput.tsx`

Restantes arquivos (perfil lido da loja, datas e seletores substituídos, chamadas sem permissão tratadas, "academia" → "instituição" e testes ajustados):

- `CLAUDE.md`
- `package-lock.json`
- `src/app/(painel)/academias/PageContent.tsx`
- `src/app/(painel)/academias/cadastrar/PageContent.tsx`
- `src/app/(painel)/academias/cadastrar/page.tsx`
- `src/app/(painel)/academias/page.tsx`
- `src/app/(painel)/academias/solicitacoes-cadastro/PageContent.tsx`
- `src/app/(painel)/armazenamento/PageContent.tsx`
- `src/app/(painel)/auditoria/PageContent.tsx`
- `src/app/(painel)/avaliacoes/guias-avaliacao-final/PageContent.tsx`
- `src/app/(painel)/comunicacao/PageContent.tsx`
- `src/app/(painel)/configuracoes/AcademiaSection.tsx`
- `src/app/(painel)/configuracoes/AdminSection.tsx`
- `src/app/(painel)/configuracoes/PageContent.tsx`
- `src/app/(painel)/configuracoes/SistemaConfiguracoesSection.tsx`
- `src/app/(painel)/configuracoes/personalizar/PageContent.tsx`
- `src/app/(painel)/encarregado/PageContent.tsx`
- `src/app/(painel)/estudantes/PageContent.tsx`
- `src/app/(painel)/estudantes/cadastrar/CadastroSingularForm.tsx`
- `src/app/(painel)/estudantes/cadastrar/PageContent.tsx`
- `src/app/(painel)/estudantes/cadastrar/massaParser.ts`
- `src/app/(painel)/estudantes/cadastrar/massaTemplate.ts`
- `src/app/(painel)/estudantes/credenciais/PageContent.tsx`
- `src/app/(painel)/faltas/configuracoes/PageContent.tsx`
- `src/app/(painel)/financas/configuracoes/mensalidade/page.tsx`
- `src/app/(painel)/financas/configuracoes/page.tsx`
- `src/app/(painel)/perfil/PageContent.tsx`
- `src/app/(painel)/professor/PageContent.tsx`
- `src/app/(painel)/professor/lancar-faltas/faltasParser.ts`
- `src/app/(painel)/professor/lancar-faltas/faltasTemplate.ts`
- `src/app/(painel)/professor/lancar-notas/notasParser.test.ts`
- `src/app/(painel)/professor/lancar-notas/notasParser.ts`
- `src/app/(painel)/professor/lancar-notas/notasTemplate.ts`
- `src/app/(painel)/professores/PageContent.tsx`
- `src/app/(painel)/secretarios/PageContent.tsx`
- `src/app/(painel)/solicitacoes-nif/PageContent.tsx`
- `src/app/(painel)/solicitacoes/PageContent.tsx`
- `src/app/(painel)/testes/PageContent.tsx`
- `src/app/globals.css`
- `src/components/academia/AcademiaCadastroForm.tsx`
- `src/components/avaliacoes/AvaliacoesFinaisAcademia.tsx`
- `src/components/avaliacoes/AvaliacoesFinaisAdmin.tsx`
- `src/components/avaliacoes/AvaliacoesFinaisEstudante.tsx`
- `src/components/common/UserTypeBadge.tsx`
- `src/components/comunicacao/CotaDoSpuri.tsx`
- `src/components/comunicacao/EnvioDeSms.tsx`
- `src/components/contas/PermissoesPicker.tsx`
- `src/components/contas/ProfessoresDaTurma.tsx`
- `src/components/documentos/SeletorTipoDocumento.tsx`
- `src/components/encarregado/BannerEducando.tsx`
- `src/components/encarregados/ListaEncarregados.tsx`
- `src/components/estudante/AvisoContaDesvinculada.tsx`
- `src/components/estudante/AvisoExclusaoConta.tsx`
- `src/components/estudantes/EncarregadoCadastroFields.tsx`
- `src/components/estudantes/EstudantesVistaEscalaAdmin.tsx`
- `src/components/estudantes/estudantesEscalaShared.tsx`
- `src/components/faltas/FaltasAcademia.tsx`
- `src/components/faltas/FaltasAdmin.tsx`
- `src/components/faltas/FaltasEstudante.tsx`
- `src/components/form/BuscarEstudanteSelect.tsx`
- `src/components/guards/UnauthorizedAccess.tsx`
- `src/components/header/NotificationDropdown.tsx`
- `src/components/header/UserDropdown.tsx`
- `src/components/modulos/BloqueioDeAcoes.test.tsx`
- `src/components/notas/NotasAcademia.tsx`
- `src/components/notas/NotasAdmin.tsx`
- `src/components/notas/NotasEstudante.tsx`
- `src/components/paineis/AnularReativarMensalidadePainel.tsx`
- `src/components/paineis/AnularReativarObrigacoesForm.tsx`
- `src/components/paineis/CancelarCobrancaPainel.tsx`
- `src/components/paineis/CursosPainel.tsx`
- `src/components/paineis/EstudantePagamentosPainel.tsx`
- `src/components/paineis/FacturacaoPainel.tsx`
- `src/components/paineis/FinanceiroConfiguracoesRootPainel.tsx`
- `src/components/paineis/GestaoCobrancasPainel.tsx`
- `src/components/paineis/InicioCobrancaPainel.tsx`
- `src/components/paineis/MateriaPainel.tsx`
- `src/components/paineis/MensalidadeCriarPainel.tsx`
- `src/components/paineis/MensalidadeEditarPainel.tsx`
- `src/components/paineis/MensalidadeListaPainel.tsx`
- `src/components/paineis/MinhaAssinaturaPainel.tsx`
- `src/components/paineis/PagamentosManuaisPainel.test.tsx`
- `src/components/paineis/PagamentosManuaisPainel.tsx`
- `src/components/paineis/PagamentosMensalidadesPainel.tsx`
- `src/components/paineis/PagamentosShared.tsx`
- `src/components/paineis/ProvedorPagamentoPainel.test.tsx`
- `src/components/paineis/ServicosExtrasCatalogoPainel.tsx`
- `src/components/paineis/SumarioPainel.tsx`
- `src/components/paineis/TransportePainel.tsx`
- `src/components/paineis/TurmasPainel.tsx`
- `src/components/paineis/financeiroNivelShared.tsx`
- `src/components/paineis/financeiroShared.tsx`
- `src/components/professor/LancamentoProfessor.tsx`
- `src/components/user-profile/ContaPessoaCard.tsx`
- `src/components/user-profile/Details.tsx`
- `src/lib/api/client.ts`
- `src/lib/api/services.ts`
- `src/lib/paginas.ts`
- `src/lib/perfil-efetivo.ts`
- `src/lib/termos.ts`
- `src/types/api.ts`
- `vitest.setup.ts`
- `src/components/form/DatePicker.test.tsx`
- `src/components/form/datepicker/kendo.css`
- `src/components/form/datepicker/kendo.scss`
- `src/components/form/datepicker/tema.css`
- `src/components/ui/subtela/escape.test.tsx`
- `src/lib/utils/escape.ts`

## Relação com a Tarefa 72 (entrou em `main` durante este trabalho)

Este trabalho foi feito em cima dela. Em comum: `comunicacao/PageContent.tsx`, `estudantes/credenciais/PageContent.tsx`, `CotaDoSpuri.tsx` e `EnvioDeSms.tsx`. As regras novas aplicaram-se às telas dela: o `<select>` de `EnvioDeSms` passou a `SearchableSelect` e os textos a "instituição".

## Validação realizada

- Base (`904dad1`): `tsc` e `eslint` limpos, 196 testes.
- Com a mudança: `tsc` e `eslint` limpos, **46 arquivos, 221 testes** a passar; `npm ci` e `yarn install --frozen-lockfile` limpos; `next build` concluído **numa cópia sem a fonte do Google** (inacessível no ambiente).
- Navegador (Chromium, back-end e PostgreSQL reais): as 76 rotas do manifesto com cinco secretários de permissões diferentes, uma instituição e um `fpp`, sem ciclo (no máximo um `/meu-perfil` por rota). Na última varredura dos secretários, nenhum erro de JavaScript nem 403; restam 404 esperados (código inexistente, ano letivo não definido). Capturas em claro, escuro e telemóvel.

| Regra desfeita | Teste que falhou |
| --- | --- |
| Código antigo do layout | `layout.test.tsx` (recarrega a página) |
| Esqueleto na página de módulo | `BloqueioDeAcoes.test.tsx` |
| `Escape` sem a verificação | `subtela/escape.test.tsx` |
| Campo de data ou seletor nativo | `campos.guarda.test.ts` |
| Texto com "academia" | `termo-instituicao.test.ts` |

## Falha antiga que não é desta tarefa

Nenhuma nos testes.

## Fora de escopo

Renomear `useUserCookie`. Implementar o Plano 3. Testes em telefones físicos.

## Resultado

Feito como descrito.
