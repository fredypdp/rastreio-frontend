# CLAUDE.md — `rastreio-frontend` (Spuri)

> Fonte fixa para conferir se o código continua de acordo com o planejado. É lido em toda conversa e **vale mais do que a memória do chat**. Criado na Tarefa 49 (Parte 29 do Plano de Atualizações 1). **Atualize-o na mesma entrega** que mudar uma regra, uma tela de referência ou o processo de entrega. O arquivo irmão do back-end (`rastreio-backend/CLAUDE.md`) guarda as regras de negócio por módulo; aqui ficam as regras **da interface**.

## 1. Ordem de verdade

1. **O back-end decide.** Permissão, assinatura, preço, limite e estado vêm do servidor; a interface só **mostra ou esconde**. Se o front e o servidor divergirem, vale o servidor, e a divergência é reportada.
2. O **código** e a **`Documentação da API.md`** do `rastreio-backend` (contrato das rotas e dos campos).
3. Os **planos** (`docs/Planos de Atualização/` do back-end: 1, 2 e 3, planos irmãos) para o que deve existir.
4. Os documentos de tarefa em `src/docs/Tarefas feitas/` para saber por que cada tela está como está.

Se o código faz algo que o plano não diz, **não invente a regra**: vai para a seção 6.

## 2. Pilha e mapa

Next.js 16 (App Router) · React 19 · TypeScript 5.9 · Tailwind 4 (tema TailAdmin) · ApexCharts. Português do Brasil nos textos ao usuário.

| Caminho | O que é |
| --- | --- |
| `src/app/(painel)/<área>/` | páginas do painel por área: `academias`, `administradores`, `armazenamento`, `assinatura`, `auditoria`, `avaliacoes`, `comunicacao`, `configuracoes`, `encarregado`, `estudantes`, `facturacao`, `faltas`, `financas`, `gerenciamento`, `notas`, `pagamentos`, `painel`, `perfil`, `professor`, `professores`, `secretarios`, `servicos-extras`, `solicitacoes`, `solicitacoes-nif`, `testes` |
| `src/app/(full-width-pages)/` e `src/app/page.tsx` | login, recuperação de senha, verificação de e-mail e a **landing** pública (`/`) |
| `src/components/` | componentes por área (`paineis/`, `guards/`, `modulos/`, `academia/`, `estudantes/`, `faltas/`, `notas/`, `encarregado/`, `contas/`, `landing/`, `ui/`…) |
| `src/lib/api/` | **todo** acesso ao back-end: `client.ts` (fetch, token, erro), serviços por área (`*-service.ts`, `services/`), `modulos-normalizar.ts` (rede de segurança contra `null`) |
| `src/lib/paginas.ts` | **manifesto único de páginas** (Parte 14 do Plano 2): para cada `page.tsx`, quem a abre, a permissão do secretário, o módulo e o item da barra lateral. Barra, guard, módulo da rota e rota inicial são **derivados dele** |
| `src/lib/route-guards.ts` | `ROUTE_PERMISSIONS` e `checkRoutePermission`, **derivados do manifesto**, com `RouteGuard.tsx` em `components/guards/` |
| `src/lib/perfil-efetivo.ts` e `perfil-efetivo-regras.ts` | tipo **efetivo** e tipo **real** do usuário; o que o secretário pode abrir (derivado do manifesto) |
| `src/context/` | `ModulosContext` (módulos ativos), `SidebarContext`, `ThemeContext` |
| `src/types/` | tipos do contrato (`api.ts`, `modulos.ts`, `contas.ts`…) |
| `src/docs/` | tarefas (`Tarefas feitas/`, `Lista de Tarefas/`) e o **Modelo de Tarefa - Frontend.md** |

## 3. Regras da interface (cada uma aponta onde é aplicada)

| # | Regra | Onde |
| --- | --- | --- |
| 1 | A interface **não decide** permissão: o `tipo` do perfil é o **efetivo** e só serve para mostrar; quem nega é o servidor. O perfil vive na loja da sessão (`lib/sessao/`), **nunca num cookie** (acima de 4096 bytes o navegador descarta-o em silêncio: foi o ciclo de recarregamentos do secretário): há um só pedido a `/meu-perfil` por carregamento, partilhado, e nenhum componente recarrega a página para o ver | `lib/perfil-efetivo.ts` (secretário → `academia`; encarregado → `estudante` quando há educando escolhido; professor → `professor`), `lib/sessao/perfil-store.ts`, `app/(painel)/layout.test.tsx` |
| 1b | **A página abre primeiro, carrega depois** (todo o painel; a landing page é estática): a moldura aparece logo e só o conteúdo mostra esqueleto ou aviso de carregamento. Nada que dependa do tipo, das permissões ou do módulo é montado antes de se saber quem é | `components/guards/RouteGuard.tsx`, `components/common/EsqueletoDaPagina.tsx`, `app/(painel)/loading.tsx`, `app/(painel)/layout.test.tsx` |
| 2 | Rota nova **declara quem a abre**; sem declaração a rota não é pública por engano | **uma entrada em `lib/paginas.ts`** (`tipos`: `public`, `authenticated` ou lista de tipos; `redireciona`); o teste-guarda `lib/paginas.test.ts` reprova `page.tsx` sem entrada |
| 3 | O secretário só vê o que as permissões dele abrem | `lib/paginas.ts` (campos `permissao`, `soContaDaAcademia`, `negadaAoSecretario`; `secretarioPodeAbrirPagina`); a permissão citada tem de existir em `lib/permissoes-contrato.json` (cópia de `docs/Contratos/permissoes-do-secretario.json` do back-end) |
| 4 | Módulo inativo **reflete** o servidor e **nunca bloqueia por conta própria**: em erro, nada é bloqueado; enquanto o servidor não respondeu, a página de um módulo mostra o esqueleto (nem o conteúdo, nem o bloqueio) e os itens de módulo ainda não entram na barra | `context/ModulosContext.tsx` (`carregando`, `erro`), `components/modulos/BloqueioDeAcoes.tsx` |
| 5 | Dinheiro em Kwanza: valor lido por **uma** função que recusa (nunca arredonda) zero, negativo, mais de 2 casas e acima do teto do banco; o preço final **vem do servidor** | `lib/dinheiro.ts` (`lerValor`, `MAX_VALOR_KZ`) |
| 6 | Texto com "período": o tipo vem entre parênteses e é **da academia** (`período (trimestre)` na escola, `período (semestre)` no superior); nunca "trimestre/semestre" cru | `lib/periodo.ts` |
| 7 | Toda lista que o servidor pode mandar `null` é normalizada **no serviço**, num ponto só; componente não faz `.length` em dado cru | `lib/api/modulos-normalizar.ts` (Parte 29-3) |
| 8 | Segredo (token, chave de provedor) nunca é exibido nem registrado em log; o token vive em cookie com expiração configurável | `lib/api/client.ts` (`tokenStorage`, `NEXT_PUBLIC_LOGIN_TOKEN_COOKIE_EXPIRATION_HOURS`) |
| 9 | A página `/testes` só existe em ambiente de teste ou desenvolvimento | `lib/app-env.ts` (`isTestesPageEnabled`) |
| 10 | Menor de idade: ações do nível escolar passam pelo encarregado (o front só mostra a tela certa; a regra é do servidor) | `components/encarregado/`, `lib/utils/educando.ts` |
| 11 | A landing (`/`) é única e pública, otimizada para SEO, AEO e GEO; **sem preços** dos módulos | `app/page.tsx`, `components/landing/`, `app/sitemap.ts`, `app/robots.ts` |
| 12 | **Nada da tecnologia de proteção e auditoria dos registos aparece no front-end** (texto, comentário em dado de página, nome de serviço ou de rota). Só a mensagem superficial: há tecnologia criptográfica que protege contra invasões e, se um dado for alterado, o registo volta à versão original e verdadeira. Proibido descrever **como** funciona (nada de cadeia, encadeamento, hash, ledger, eventos, imutabilidade, verificação periódica, reconstrução a partir de registos). O código do front vai para o navegador de qualquer pessoa, concorrentes incluídos | `data/landing.ts` (módulo Auditoria e pergunta \"Porquê escolher o Spuri?\"), `components/landing/LandingContent.tsx`, `public/llms.txt`; varredura de termos na seção 5 |
| 13 | O **cadastro público de instituição está desabilitado**: não há página nem entrada no manifesto (`lib/paginas.ts`); a adesão é pelo pedido de demonstração por e-mail. O serviço `academiaPublicaService` e a prop `showSenhaField` ficam para o caso de voltar | `lib/paginas.ts`, `components/landing/LandingHeader.tsx`, `lib/api/services.ts`, `components/academia/AcademiaCadastroForm.tsx` |
| 14 | **Facturação (Ulemo, Parte 12)**: o recibo de cada pagamento aparece no detalhe da cobrança só para quem pagou (o servidor decide quem vê; cobrança de outro dá 404 e some) e o erro interno de emissão **nunca** chega ao pagador; as chaves Ulemo são digitadas em campo de senha, enviadas uma vez e **nunca** exibidas de novo (só a ponta mascarada); credenciais, regras fiscais e nota de crédito só aparecem para a conta da academia (o secretário só consulta, e o FPP vê a facturação do Spuri); o PDF só se baixa pela API autenticada, sem link público | `app/(painel)/facturacao/`, `components/paineis/FacturacaoPainel.tsx`, `components/paineis/ReciboDoPagamento.tsx`, `lib/api/facturacao-service.ts`, `lib/utils/baixar-blob.ts` |
| 15 | **Demonstração gratuita (Tarefa 52)**: o cadastro de estudantes e de encarregados funciona (teto de 500 estudantes) mas as credenciais **não são enviadas**; a página `/estudantes/credenciais` abre **com ou sem o módulo pago**, mostra o caso e só ativa o botão de enviar quando o servidor diz `pode_enviar` (Gestão Acadêmica paga). Secretário e professor continuam com credencial por e-mail. **Só para quem ainda não paga (Tarefa 55)**: o botão segue `demonstracao.disponivel`, que o servidor zera com plano ou módulo pago em curso | `app/(painel)/estudantes/credenciais/`, `lib/api/guias-credenciais-service.ts` (`credenciaisPendentesService`) |
| 16 | **Avaliação final do superior (Parte 3 do Plano 2)**: fixa no código, sem telas de regras nem de categorias. O **guia (PDF)** tem página própria (`/avaliacoes/guia-avaliacao-final`, só superior) e **qualquer administrador** o baixa em Avaliações → Guias de avaliação final, onde também vê as instituições sem avaliação final. Enquanto uma instituição não tem a avaliação final, o admin e ela veem um aviso (ela só o texto genérico) | `components/avaliacoes/GuiaAvaliacaoFinalAcademia.tsx`, `components/avaliacoes/AvisoAvaliacaoFinal.tsx`, `app/(painel)/avaliacoes/guias-avaliacao-final/` |
| 20 | **Recálculo sempre visível (Parte 32)**: toda tela que mostra o resultado de uma avaliação final usa o selo único (antes, agora, motivo, exame anulado); avaliação nunca recalculada não mostra nada | `components/avaliacoes/SeloRecalculo.tsx`, `lib/recalculo.ts` |
| 21 | **Passo opcional no Guia de Configuração (Parte 35)**: não bloqueia os seguintes, não conta no «X de Y» e nunca é o «Próximo passo» | `hooks/useAcademiaConfiguracaoStatus.ts` |
| 17 | **Nenhum formulário em modal (Tarefa 53)**: formulário, e confirmação **com campo** (motivo), abre numa **subtela** (`<Subtela>` de `components/ui/subtela`, com o contexto `context/SubtelaContext`): ela ocupa o lugar do conteúdo da página, que fica **escondido e montado** (filtros e página não se perdem) e tem o botão "Voltar" padrão. O `<Modal>` só fica para confirmação **sem campo**, progresso/resultado de lote e consulta. Não crie formulário em `<Modal>` nem em overlay à mão | `components/ui/subtela/index.tsx`, `context/SubtelaContext.tsx`, `app/(painel)/layout.tsx` |
| 18 | **Um só botão "Voltar" de subtela (Tarefa 53)**: `<BotaoVoltar>` (modelo "← Voltar para estudantes": borda cinza, canto arredondado, seta). `href` para subtela com rota, `onClick` para subtela por estado, `destino` para o texto "Voltar para ...". Rodapé de formulário usa "Cancelar", nunca outro "Voltar" | `components/common/BotaoVoltar.tsx` |
| 19 | **Navegação por módulos (Tarefa 53)**: a barra lateral tem **seções** (Geral, Gestão Acadêmica, Finanças, Facturação, Serviços, Comunicação, Administração) definidas no manifesto (`ITENS_DA_BARRA` em `lib/paginas.ts`); a página nova entra na barra pelo campo `barra` da sua entrada, e `AppSidebar.tsx` só desenha. O breadcrumb mostra o módulo da página (`moduloDaRota`). Dentro de cada seção os itens são **grupos por contexto** (Estudantes, Cursos e Matérias, Notas, Faltas, Avaliações, Ano Letivo…): a configuração de um assunto fica no grupo do assunto, não em Configurações, e um grupo com um único subitem visível vira link direto. O gerenciamento dos módulos (preços, pagamentos manuais) vive em `/modulos`, não em Configurações (os endereços antigos só redirecionam) | `layout/AppSidebar.tsx`, `components/common/PageBreadCrumb.tsx`, `app/(painel)/modulos/` |
| 19b | **Estados do módulo (Parte 14, Tarefa 54)**: o servidor devolve `situacao` por módulo: `ativo`, `consulta` (já contratado, inativo: só consulta) ou `oculto` (nunca usado: a página some da barra e, pelo endereço direto, mostra `ModuloOcultoBloqueio`; o servidor também recusa a consulta). Sem `situacao` (servidor antigo) ou sem resposta, nada é escondido. O administrador nunca é afetado | `context/ModulosContext.tsx` (`situacaoDoModulo`), `lib/paginas.ts` (`visivelNaBarra`), `components/modulos/BloqueioDeAcoes.tsx`, `components/modulos/ModuloOcultoBloqueio.tsx` |
| 19c | **Processo longo em etapas** usa o único componente `Assistente` (`components/common/Assistente.tsx`); a etapa vive na URL (`?etapa=`, hook `useEtapaNaUrl`, página dentro de `Suspense`); **segredos e senhas nunca vão para a URL nem para o armazenamento do navegador** | `components/common/Assistente.tsx`, `components/paineis/ProvedorPagamentoPainel.tsx` |
| 20 | **/assinatura em subtelas (Tarefa 53)**: o cartão de cada módulo é um link para `/assinatura/[modulo]` (título "Assinatura — Módulo de {nome}", com os **recursos** do módulo, vindos da landing); "Como funciona a cobrança", "Mais estudantes (excedente)", "Histórico de períodos" e "Pedidos e pagamentos" são botões para subtelas próprias, **não** aparecem na tela principal. Os números da demonstração (15 dias, 500 estudantes) estão em `lib/modulos/demonstracao.ts` e seguem o back-end | `components/paineis/assinatura/`, `components/paineis/MinhaAssinaturaPainel.tsx`, `data/modulos-recursos.ts` |
| 21 | **Anular, cancelar e reativar cobrança desativados (Tarefa 53)**: os botões ficam sem clique e mostram o aviso "estamos revendo as melhores regras" enquanto `ACOES_DE_COBRANCA_ATIVAS` (`lib/regras-em-revisao.ts`) for `false` (Parte 28 do Plano de Atualizações 2, no back-end). Reativar = trocar a constante. O cancelamento de **pedido de módulo** em Assinatura continua ativo | `lib/regras-em-revisao.ts`, `components/paineis/AvisoRegrasEmRevisao.tsx` |
| 22 | **Professor por disciplina (Tarefa 53)**: o cadastro do professor exige **ao menos uma disciplina** (matéria + ano acadêmico, `SeletorDisciplinas`) e **não** liga turma. A turma do professor escolhe-se em Gerenciamento > Turmas > "Professores da turma" (só aparece quem tem a disciplina). Caixas de seleção em cartão (`CaixaDeSelecao`) são o padrão para listas de marcar | `app/(painel)/professores/`, `components/contas/ProfessoresDaTurma.tsx`, `components/contas/SeletorDisciplinas.tsx` |
| 23 | **Cadastro independente de academia (Tarefa 53)**: a página `/cadastro-academia` (pública, fora de buscadores) **não tem link em nenhum lugar** da plataforma nem da landing: o endereço é enviado direto aos clientes. Quem pede define a senha; o pedido vira **solicitação**, que o FPP aprova ou reprova em Academias > Solicitações de cadastro | `app/(full-width-pages)/cadastro-academia/`, `app/(painel)/academias/solicitacoes-cadastro/` |
| 24 | **Reenvio de credenciais de secretário e professor (Tarefa 55; back-end Tarefa 152)**: botão "Reenviar credenciais" na linha de cada conta **ativa** de Secretários (só a academia) e de Professores (academia, ou secretário com `professores.gerir`); a confirmação abre em **subtela** e diz o canal verdadeiro (secretário: e-mail, obrigatório no cadastro e enviado já na criação, **sem senha: leva o link de ativação**, regra 38; SMS só em contas antigas sem e-mail; professor: SMS, e-mail na demonstração) e que a senha atual e as sessões deixam de valer. O indicador "Credenciais pendentes" é o `deve_alterar_senha` da conta. **Falha de envio nunca apaga nem desativa conta**: o aviso diz que a senha foi redefinida e a conta continua ativa, e o texto do cadastro manda reenviar, nunca "excluir e criar de novo". O serviço `encarregadoService.reenviarCredenciais` já existe, mas **ainda sem tela** (entra na página Encarregados, Parte 15 do Plano 2). O aviso "demonstração já usada" só aparece para quem de fato a usou; quem apenas paga não o vê e o `409 demonstracao_indisponivel_com_plano_pago` recarrega a tela **A tela nunca diz a causa interna** (ambiente, provedor, configuração): só o que a pessoa pode fazer. | `lib/contas/reenvio-credenciais.ts`, `components/contas/AvisoCredenciaisConta.tsx`, `app/(painel)/secretarios/`, `app/(painel)/professores/`, `lib/modulos/demonstracao.ts` |
| 25 | **Termos do sistema (Tarefa 57; back-end Tarefa 154)**: texto visível usa **"Disciplina"** (escola), **"Cadeira"** (superior) ou **"Disciplina/Cadeira"** (sem academia, o administrador) pelo **nível da academia do usuário**; nunca "matéria" nem "matéria disciplinar" escritos na tela, e **"sistema de gestão"**, nunca "plataforma de gestão". Componente usa `useTermos()` (`termos.disciplina`, `termos.Disciplinas`…); texto que vem de lista ou de fora passa por `useAplicarTermos()`. É só exibição: identificadores, rotas e campos (`materia_id`, `/academia/materia`) não mudam. O guarda reprova os termos antigos em texto visível | `lib/termos.ts`, `hooks/useTermos.ts`, `lib/termos.guarda.test.ts` |
| 26 | **Nada de `alert`, `confirm` nem `prompt` do navegador (Tarefa 59)**: confirmação e aviso são `useConfirmacao()` (`hooks/useConfirmacao.tsx`: `await confirmar({ titulo, mensagem, confirmar, perigo })`, `avisar(...)`; renderize o `{dialogo}` que ele devolve); texto (motivo, observação, nome novo) é `<SubtelaDeTexto>` (`components/common/SubtelaDeTexto.tsx`). Cancelar, Esc, clicar fora e Voltar **nunca** executam a ação: antes, o `prompt` cancelado em `/solicitacoes` aprovava o pedido. O teste `lib/sem-dialogos-nativos.test.ts` falha se um arquivo voltar a chamá-los | `hooks/useConfirmacao.tsx`, `components/common/SubtelaDeTexto.tsx`, `lib/sem-dialogos-nativos.test.ts` |
| 27 | **Provedor de pagamento em etapas (Parte 14, Tarefa 58; back-end Tarefa 155)**: criar são 5 etapas (provedor → o que preparar → credenciais → webhook → revisão e ativação), editar são 4 (o provedor já está escolhido) e rotacionar o segredo são 2 (o que acontece → gerar); a etapa vai na rota (`?etapa=`, só o nome da etapa); **"← Passo anterior"** recua um passo **no histórico** (não acrescenta entradas) e o nome de uma etapa já feita faz o mesmo (só para trás), enquanto **"← Voltar para provedores"** é outro botão e sai do assistente (Tarefa 62); a página do provedor **não tem card de nota nem manual**: as instruções estão na etapa "O que preparar" (componente `AdesaoAoProvedor`) e as regras do provedor no manual de `/financas/configuracoes`, o único. ****Sem seletor de contexto**: a instituição vê os provedores dela; o administrador `fpp` vê "Minhas credenciais" (um cartão por provedor, que abre uma subtela com o passo a passo e o botão de configurar) e "Credenciais das Instituições" (lista paginada; "Ver credenciais" é só consulta e nunca mostra segredos). No texto da Intelize, **os cartões são os passos do próprio texto, com a numeração dele**, sem títulos nem legendas nossos, e "0,4%" é a única alteração ao original; em todos os provedores os requisitos são uma lista, sem caixas de marcar. Nada é gravado antes do botão final** e credenciais e segredos ficam **só em memória**: nunca na URL, em `localStorage`, `sessionStorage` nem cookie (o teste `ProvedorPagamentoPainel.test.tsx` falha se um segredo vazar). O campo `prefixo` do catálogo (ex.: `GPO_`) é só um aviso antecipado na etapa de credenciais; quem decide é a validação do servidor | `components/paineis/ProvedorPagamentoPainel.tsx`, `components/paineis/AdesaoAoProvedor.tsx`, `components/paineis/CredenciaisDasInstituicoes.tsx`, `components/paineis/ProvedorPagamentoPainel.test.tsx` |
| 27b | **Ordem e adesão aos provedores (Parte 36 do Plano 2, Tarefas 71 e 73)**: toda lista de provedores segue **Intelize, AppyPay, PayPay**, definida só em `lib/provedores.ts`. A adesão é em cartões numerados, com os requisitos em lista. A **Intelize** está "em preparação" (até o servidor a trazer no catálogo): só o passo a passo, sem credenciais nem ativação. **O texto da Intelize não se edita** além do "0,4%" (nem pontuação nem espaços), aparece sem legendas e os cartões são os passos dele: o teste compara-o caractere a caractere | `lib/provedores.ts`, `components/paineis/AdesaoAoProvedor.tsx`, `ProvedorPagamentoPainel.test.tsx` |
| 28 | **Situação acadêmica desativada (Plano 2, Parte 33)**: criar o pedido de interrupção, desvinculação ou revinculação (estudante) e aprovar ou reprovar (academia e secretário) ficam **sem clique**, com o aviso, enquanto `ACOES_DE_SITUACAO_ACADEMICA_ATIVAS` for `false`. A constante é separada da das cobranças e **as funções que enviam também a conferem**. Os pedidos feitos continuam visíveis e pendentes; a aba "Edição de dados" não muda; a Zona de Perigo do perfil e a faixa da conta desvinculada seguem a constante. A decisão **só é enviada pelo "Confirmar" de uma subtela**: "Cancelar" nunca decide nada. Os nomes completos vêm de um só lugar | `lib/regras-em-revisao.ts`, `lib/situacao-academica.ts`, `app/(painel)/solicitacoes/`, `components/estudante/AvisoContaDesvinculada.tsx`, `app/(painel)/perfil/PageContent.tsx` |
| 29 | **Grafia**: "acadêmico" e "acadêmica" (português do Brasil), nunca com acento agudo. O guarda dos termos reprova a grafia antiga | `lib/termos.guarda.test.ts` |
| 30 | **Página que não é para o tipo/nível do usuário não existe para ele (Tarefa 62)**: o manifesto (`tipos`, `modulo`, `permissao`) tem de coincidir com o que a própria tela decide; se a tela diz "indisponível para o administrador" ou devolve `UnauthorizedAccess` para um tipo que o manifesto lista, a barra mostra um item que leva a "Acesso Negado": defeito. A **Gestão de Cobranças é só da academia**. Ao criar uma página restrita, restrinja primeiro o `tipos`. O guarda em `lib/paginas.test.ts` lê as telas das páginas listadas ao administrador e falha se alguma o recusa | `lib/paginas.ts`, `lib/paginas.test.ts` |
| 31 | **Documento de identificação (Parte 9 do Plano 2)**: BI **ou** passaporte (6 a 9 letras/números), nunca os dois; número e PDF andam juntos. O do encarregado é **da conta dele**: vai no bloco `encarregado` e não se pede de novo a quem já o tem; **só o próprio encarregado o altera** (em Meus educandos); a academia apenas consulta. Não há documento de academia (alvará) | `lib/documento-identificacao.ts`, `components/documentos/`, `components/encarregados/`, `components/estudantes/EncarregadoCadastroFields.tsx` |
| 30 | **Troca de e-mail e telefone (Tarefa 66; back-end Tarefa 161)**: toda troca do próprio contato usa `ContatoComConfirmacao`; quando o servidor responde `confirmacao_necessaria` (202) aparece a etapa do código, com **"← Passo anterior"**; nada é dado como trocado antes da confirmação | `components/user-profile/ContatoComConfirmacao.tsx` |
| 31 | **Telefone verificado e recuperação por SMS**: o cartão de verificação só aparece quando o servidor diz `disponivel` (no perfil do secretário, professor e encarregado, em vez de sumir, **diz porquê**, e há também o estado e o link de verificação do e-mail: Parte 50 do Plano 2); a recuperação por SMS fica em `/esqueci-senha` (nunca na dos administradores) e mostra sempre a mensagem do servidor | `components/user-profile/VerificacaoTelefoneCard.tsx`, `VerificacaoEmailCard.tsx`, `ContaPessoaCard.tsx`, `VerificacaoContatos.test.tsx`, `components/auth/RecuperarSenhaPorSms.tsx` |
| 32 | **SMS por evento e cota (Tarefas 65 e 69)**: a configuração é só da **conta** da academia e só com o módulo Comunicação `ativo` (= com SMS); a página `/comunicacao` mostra à conta o saldo, o extrato e o histórico, e ao secretário só o histórico. Notas e faltas **não** têm SMS. Pacotes compram-se em `/assinatura/comunicacao` (o `plano` enviado é o pacote, sem limite); a cota do Spuri é uma aba só do FPP, com registo em subtela e código por e-mail. Saldo e preços vêm sempre do servidor | `components/comunicacao/`, `app/(painel)/comunicacao/PageContent.tsx`, `ModuloAssinaturaPainel.tsx`, `PacotesSms.test.tsx` |
| 33 | **Gestão Acadêmica é a base (Tarefa 68; back-end Tarefa 163)**: só ela tem campo de limite; nos outros módulos mostra-se o limite herdado e, sem Gestão paga (`gestao_academica_contratada: false`), o aviso "Contrate primeiro a Gestão Acadêmica" com a ação desabilitada. A diferença de estudantes aparece uma linha por módulo antes de pagar | `ModuloAssinaturaPainel.tsx`, `ExcedenteCompraPainel.tsx`, `PagamentosManuaisPainel.tsx`, `LinhasDeCobranca.tsx`, `LimiteDaGestao.test.tsx` |
| 34 | **Chaves de permissão nunca são texto (Tarefa 68)**: o perfil usa `permissoes_detalhes` (nomes por grupo); sem nome, não mostra | `components/user-profile/ContaPessoaCard.tsx`, `ContaPessoaCard.test.tsx`, `app/(painel)/secretarios/PageContent.tsx` |
| 35 | **"Instituição", nunca "academia", em tudo o que se lê** (menus, títulos, botões, avisos, mensagens, modelos de folha). "academia" é o termo técnico: tipo de conta, campos, rotas, nomes no código. Como as duas palavras são femininas, a concordância não muda | `lib/termo-instituicao.test.ts` (reprova o texto de interface com "academia") |
| 36 | **Um só campo de data**: `components/form/DatePicker.tsx` (KendoReact, só componentes gratuitos), o único que importa `@progress/*`. Entra e sai `AAAA-MM-DD` sem passar por UTC; mostra `DD/MM/AAAA`. Nunca `type="date"` nem outra biblioteca de datas. Ao atualizar o tema, gerar de novo `components/form/datepicker/kendo.css` (comando em `kendo.scss`). Horas (`type="time"`) ficam como estão | `lib/campos.guarda.test.ts` |
| 37 | **Um só seletor**: `components/form/SearchableSelect.tsx`, pesquisável (listas de dados) ou `isSearchable={false}` (listas curtas e fixas); a busca no servidor é a propriedade `onSearch`. Nunca `<select>`, `<datalist>` nem `react-select` fora dele; sem `<label>` ligado, passar `ariaLabel` | `lib/campos.guarda.test.ts` |
| 38 | **Link de ativação (Parte 48 do Plano 2, Tarefa 74; back-end Tarefa 169)**: por e-mail nunca vai senha; o texto das telas diz "link para definir a senha" (por SMS continua "senha temporária"). A página pública `/ativar-conta#<chave>` só define a senha (sem token de sessão), lê a chave depois do `#`, **tira-a do endereço** e guarda-a só em memória; abrir a página não chama o servidor; está fora dos buscadores e sem `Referer` | `app/(full-width-pages)/ativar-conta/`, `components/common/CredenciaisEnvioAviso.tsx`, `components/contas/AvisoCredenciaisConta.tsx` |
| 39 | **SMS agendado e automático (Parte 27 do Plano 1, Tarefa 75; back-end Tarefa 170)**: agendar é o mesmo formulário do envio manual (`EnvioDeSms`), com o público de `FiltrosDeDestinatarios`; datas e horas são de **Luanda**; regra automática da instituição só a **conta** altera (o secretário consulta e agenda); a aba «Automáticas» é só do `fpp`; o motivo interno de uma falha não se mostra | `components/comunicacao/`, `lib/comunicacao/envios-marcados.ts`, `RegrasAutomaticas.test.tsx` |

## 4. Antes de mexer

1. Leia a **tela irmã que já está correta** (o Modelo de Tarefa pede essa comparação) e as páginas, componentes, serviços, tipos e guards que a mudança toca.
2. Se o servidor mudou um campo ou rota, a tarefa irmã do back-end aparece **no topo** do documento (número + nome + repositório) e a **ordem de deploy** é dita.
3. Não duplique regra de negócio: se precisar dela, leia o `CLAUDE.md` do back-end e a API.
4. Todo acesso a rota nova passa por `lib/api/` (serviço + tipo em `types/`), nunca `fetch` solto num componente.

## 5. Validação mínima antes de entregar

```bash
npm ci            # ou npm install; descarte mudanças em yarn.lock / package-lock.json
npx tsc --noEmit
npx eslint .
npm test           # Vitest (Tarefa 54)
npx next build    # NÃO correr no sandbox do Claude (ver nota abaixo)
```

**Nota (`next build` no sandbox do Claude):** o sandbox não tem acesso ao Google Fonts, por isso o build falha sempre ao descarregar a fonte (`Outfit`, em `src/app/layout.tsx`). **Não tente executá-lo ali** (nem substituir a fonte para o contornar): é gasto desnecessário. Valide com `tsc`, `eslint` e `npm test`, e diga que o `next build` não foi executado.

Varredura da regra 12 (não pode haver resultado em texto visível ou em serviço; ocorrências só em comentários de tipos que não vão para o navegador devem ser explicadas na tarefa):

```bash
grep -rniE "ledger|event.?sourc|hash|cadeia de|imutab|blockchain|append.only|verificar-integridade|criptogr" src public --include=*.ts --include=*.tsx --include=*.txt | grep -v "^src/docs"
```

Esperado hoje: só as mensagens superficiais sobre \"tecnologia criptográfica\" na landing (`data/landing.ts`, `public/llms.txt`).

`tsc` sem erros e `eslint` sem problema **novo** em relação ao baseline de `main` (liste os antigos, arquivo a arquivo). Se a lógica for testável isoladamente (guarda de rota, normalizador, leitura de valor), execute-a de verdade e mostre o resultado. O projeto **não tem framework de testes**: dizer isso quando for o caso, e dizer quando a parte visual não pôde ser vista num navegador.

## 6. A confirmar (o código faz, o plano não diz)
1. Testes automatizados: **Vitest** (Tarefa 54), `npm test` (`vitest run`). Lógica pura roda em `node`; componente começa com `// @vitest-environment jsdom`. Os arquivos `*.test.ts(x)` ficam ao lado do que testam. O teste `lib/paginas.test.ts` é o guarda do manifesto: não o enfraqueça para fazer passar.
1. Não há framework de testes no front; a decisão de adotar um (Vitest, por exemplo) é do usuário.
2. A lista completa de permissões do secretário no menu vem do back-end; este arquivo não a reproduz.
3. O comportamento visual de cada tela não foi conferido em navegador nesta tarefa.
4. A tela de Facturação (e o recibo no detalhe do pagamento) foi validada por `tsc`, `eslint` e build, não em navegador; o texto de cada estado do documento deve ser lido por quem conhece o fluxo.

---

## 7. Como criar uma tarefa (29-2)

### 7.1 Princípios (valem nos dois modos)

1. **Analise antes de implementar:** páginas, componentes, serviços, tipos e guards de rota que a mudança toca. Para tudo o que o usuário não instruiu, escolha **a melhor opção para a segurança**.
2. **Ambiguidade:** escolha a interpretação mais razoável, diga qual foi e pergunte **no fim, só o que muda o resultado**.
3. **Valide de verdade** (seção 5) e diga o que não foi possível validar.
4. **Documento de tarefa** pelo `src/docs/Tarefas feitas/Modelo de Tarefa - Frontend.md`: só **explica o que foi atualizado e onde** (arquivo → componente, função ou trecho com linha → o que mudou), **sem código de implementação**; traz a dependência do back-end no topo, a validação, a ordem de deploy e o **fora de escopo**.
5. **Numeração própria deste repositório**: continue a última de `src/docs/Tarefas feitas/`. Pendente nasce em `src/docs/Lista de Tarefas/` com `Estado: pendente`; tarefa já implementada nasce em `src/docs/Tarefas feitas/` com `Estado: feito` e a seção Resultado. **Atenção:** aqui os documentos ficam em `src/docs/`, não em `docs/`.
6. **Base e divergência:** diga o commit de `main` usado e dê `git diff --stat <hash> origin/main -- <arquivos>` para o usuário detectar divergência antes de substituir.
7. **Apagar, renomear ou mover** arquivo: liste **cada caminho** e confira com `git ls-tree` que existe na base.
8. **Ordem de deploy** com o back-end e **fora de escopo** sempre explícitos.
9. **Termine com UM bloco de comandos git** (formato em 7.4).

### 7.2 Modo A — pelo site do Claude (sem acesso ao repositório vivo)

Você recebeu **zips** (ou links) e tem um sandbox, **sem** o repositório como diretório de trabalho com `git` remoto autenticado.
- Trabalhe numa cópia; `git fetch` pode falhar em repositório privado: diga a base usada e **dê o comando** de conferência.
- Entregue **um pacote zip** com os **arquivos completos e atualizados** (nunca patches), na **mesma estrutura de pastas** do repositório, para **copiar por cima da raiz**; o documento da tarefa vai dentro do zip, em `src/docs/`.
- O bloco git **assume que o zip já foi copiado**: só faz a parte do git.

### 7.3 Modo B — Claude Code no CLI (com o repositório)

O diretório de trabalho **é** o repositório e você tem `git`.
- **Altere o código direto**, rode a validação e **não gere zip**.
- Escreva o documento da tarefa em `src/docs/` e atualize este `CLAUDE.md` se uma regra mudou.
- `git fetch origin main` antes de começar; confira se a base mudou e reserve o número da tarefa pela última de `origin/main`.
- **Faça o commit você mesmo**, com o **mesmo texto de commit** do modo A. Só faça `git push` se o usuário pedir. Apagar, renomear e mover: `git rm` e `git mv` direto.

### 7.4 Bloco git (modo A) e texto de commit (os dois modos)

Um único bloco, **só comandos git**, encadeados com `\` e `&&` (se um passo falhar, nenhum seguinte roda; o `git push` entra **na mesma linha do `git commit`**, porque uma linha que comece por `&&` depois do `EOF` é erro de sintaxe), caminhos relativos à raiz entre aspas se tiverem espaço:

```
git rm -q -- <caminhos> \          # omita se não houver o que apagar
&& git mv <origem> <destino> \     # omita se não houver o que renomear ou mover
&& git add -A \
&& git commit -F - <<'EOF' && git push origin main
tipo(escopo): resumo (tarefa N)

- item
- item
EOF
```

**Vale para toda entrega de pacote**, com ou sem tarefa (só plano ou só documentação incluídos): o bloco vem em ```` ```bash ````, precedido de **"Back-end:"** ou **"Front-end:"**. Sem tarefa, o título não leva `(tarefa N)`.

Mensagem em **ASCII, sem acentos**: título `tipo(escopo): resumo (tarefa N)`, linha em branco e linhas `- item`. Se não houver o que apagar, renomear ou mover, **diga isso** e comece o bloco em `git add -A`.
