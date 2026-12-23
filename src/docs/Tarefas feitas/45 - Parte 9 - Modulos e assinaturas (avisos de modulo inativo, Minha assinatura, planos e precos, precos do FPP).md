# (feito) Tarefa 45 — Parte 9: módulos e assinaturas — aviso de módulo inativo, Minha assinatura, planos e preços e preços do FPP (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `e5e22f0`
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** depende da **Tarefa 141 do `rastreio-backend`** já em produção (API 6.0.0). Sem ela, `GET /modulos/ativos` responde 404: o contexto de módulos marca erro, **não bloqueia nada** e não mostra aviso; as telas novas (`/assinatura`, `/assinatura/[modulo]`, `/configuracoes/modulos-precos`) mostram o erro de carregamento. Com a 141 sem esta tarefa, o front antigo continua a funcionar e só mostra o erro genérico "Serviço indisponível no momento" nas ações bloqueadas.

---

## Contexto

Parte 9 do `Plano de Atualizações 1.md`, lado do front. O back-end (Tarefa 141) passou a bloquear as **ações** de um módulo inativo (a consulta continua) e a recusar o cadastro de estudantes acima do limite. O front tem de **refletir** isso: mostrar de forma clara que o módulo está inativo, dar à academia o caminho para contratar, desativar o que é ação, mostrar o estado da assinatura e permitir ao FPP editar os preços. **Quem decide é sempre o servidor**: o front só avisa e desativa; se algo escapar, a API recusa com a mesma mensagem.

## O que foi atualizado e onde

**11 arquivos alterados + 14 novos** (13 de código e este documento).

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/types/modulos.ts` (**novo**) | — | Tipos da seção 29 da API: `EstadoModulo`, `ModulosAtivosResponse`, `AssinaturaResponse`, cotações, preços e versões |
| `src/lib/api/modulos-service.ts` (**novo**) | `modulosService`, `assinaturaService`, `modulosAdminService` | As 10 rotas novas: módulos ativos, Minha assinatura, cotações, demonstração, preços, versões, pedido e confirmação de alteração, assinatura de uma academia |
| `src/lib/api/index.ts` | linha 24 | Exporta os três serviços |
| `src/lib/api/client.ts` | `ApiErrorEnvelope` (linha 89), constantes (101) e `asApiErrorEnvelope` (201) | O envelope de erro passa a trazer `modulo`, `recurso`, `plano`, `pode_contratar`, `limite`, `estudantes_ativos`, `vagas_restantes`, `pode_comprar_excedente` e `pedidos`; constantes dos códigos `modulo_inativo`, `recurso_indisponivel`, `limite_estudantes` |
| `src/lib/modulos/rotas.ts` (**novo**) | `moduloDaRota`, `recursoDaRota`, `rotaAssinaturaDoModulo` | Regras puras: qual módulo governa cada página (espelho de `internal/modulos/rotas.go`) e a rota de assinatura de cada módulo |
| `src/context/ModulosContext.tsx` (**novo**) | `ModulosProvider`, `useModulos` | Consulta `GET /modulos/ativos` (qualquer perfil, menos admin), reconsulta ao mudar de página ou voltar à aba (no máximo a cada 15 s). Enquanto carrega ou se o servidor não responde, **nada é bloqueado** |
| `src/components/modulos/AvisoModuloInativo.tsx` (**novo**) | `AvisoModuloInativo` | Aviso no topo de toda tela de um módulo inativo (ou de um recurso excluído da demonstração, como `/estudantes/cadastrar`). A academia vê o botão "Ver planos e contratar"; os outros perfis veem só "Serviço indisponível no momento", sem botão |
| `src/components/modulos/BloqueioDeAcoes.tsx` (**novo**) | `BloqueioDeAcoes` | Embrulha o conteúdo do painel: com o módulo inativo, formulários não enviam e os botões de envio e os marcados com `data-acao` ficam desativados |
| `src/app/(painel)/layout.tsx` | importações (17), `AvisoModuloInativo` (112), `BloqueioDeAcoes` (113) | Provedor de módulos, aviso e bloqueio de ações em volta do conteúdo |
| `src/app/globals.css` | bloco "Parte 9" (742) | Estilo de desativado para `form button[type=submit]` e `[data-acao]` quando o módulo está inativo |
| `src/components/ui/button/Button.tsx` | prop `acao` (14) | Marca um botão como ação de módulo (`data-acao`); sem a prop nada muda |
| `src/components/paineis/modulosShared.tsx` (**novo**) | — | Formatação e rótulos: nomes de plano e origem, dias restantes, situação do período |
| `src/components/paineis/MinhaAssinaturaPainel.tsx` (**novo**) | `MinhaAssinaturaPainel` | Minha assinatura: limite de estudantes (atual, ativos, vagas, contrato anterior), cartão de cada módulo (estado, plano, fim, limite), demonstração gratuita e histórico de períodos |
| `src/components/paineis/ModuloAssinaturaPainel.tsx` (**novo**) | `ModuloAssinaturaPainel` | Planos e preços de um módulo: limite sugerido (atual, ou do contrato anterior, ou estudantes ativos), preço de cada plano ao preço vigente, Facturação (preço fixo) e Comunicação (pacotes). O botão de contratar fica desativado |
| `src/components/paineis/ModulosPrecosPainel.tsx` (**novo**) | `ModulosPrecosPainel` | Preços dos módulos para o FPP: lista por módulo, histórico de versões e alteração em dois passos (valor e motivo → código de 6 dígitos por e-mail → confirmação) |
| `src/app/(painel)/assinatura/page.tsx` e `assinatura/[modulo]/page.tsx` (**novos**) | — | Páginas de Minha assinatura e da assinatura de cada módulo |
| `src/app/(painel)/configuracoes/modulos-precos/page.tsx` (**novo**) | — | Página dos preços |
| `src/lib/route-guards.ts` | `/configuracoes/modulos-precos` (127), `/assinatura` e `/assinatura/[modulo]` (134) | Preços só para admin; assinatura só para a conta da academia |
| `src/lib/perfil-efetivo-regras.ts` | lista de rotas reservadas à academia (10) | `/assinatura` fica reservada à conta da academia: o secretário não a abre |
| `src/layout/AppSidebar.tsx` | item "Assinatura" (41), regra de exibição (287), "Preços dos módulos" (168) | "Assinatura" só para a conta da academia; "Preços dos módulos" em Configurações, para o FPP |
| `src/app/(painel)/estudantes/cadastrar/CadastroSingularForm.tsx` | `catch` (574) e aviso de erro (859) | Quando o servidor recusa por limite de estudantes, mostra o limite, os ativos e o atalho "Ver planos e comprar o excedente" (só para a academia) |
| `src/app/(painel)/secretarios/PageContent.tsx` e `professores/PageContent.tsx` | validação (98 e 129) e campo de e-mail (251 e 295) | Durante a demonstração o e-mail é obrigatório (as credenciais vão por e-mail) e o campo explica isso |

### Comportamento resultante

- **Academia** (conta principal): módulo inativo → aviso no topo da tela com "Ver planos e contratar"; as ações da tela ficam desativadas e a consulta funciona. "Assinatura" no menu mostra o estado de cada módulo, o limite, a demonstração (botão de 15 dias, uma vez) e o histórico.
- **Secretário, professor, estudante e encarregado:** o mesmo aviso, **sem botão**, com o texto genérico "Serviço indisponível no momento". Não veem "Assinatura" nem abrem `/assinatura`.
- **FPP:** "Configurações → Preços dos módulos". Alterar preço exige o código enviado ao e-mail; o histórico mostra de quem, quando e porquê.
- **Demonstração:** em `/estudantes/cadastrar` aparece o aviso de que o cadastro de estudantes não existe na demonstração; ao criar secretário ou professor o e-mail passa a ser obrigatório.

## Validação realizada

**Baseline (`main` @ `e5e22f0`):** `npx tsc --noEmit` sem erros; `npx eslint .` com 6 problemas antigos (2 erros e 4 avisos): `verificar-email/[token]` (setState em efeito), `Calendar.tsx` (`Date.now` na renderização), `SelecaoContextoMassa.tsx` (2 avisos de diretiva sem uso) e `AppSidebar.tsx` (2 avisos de hooks).

**Num clone novo de `main` com a pasta copiada por cima:** `npx tsc --noEmit` sem erros (saída 0); `npx eslint .` com os **mesmos 6 problemas**, nenhum novo (comparação arquivo a arquivo e por regra; só mudou a linha dos avisos do `AppSidebar.tsx`, que andou 4 linhas).

**`next build`:** falha em `main` e com esta tarefa pelo mesmo motivo: o ambiente de validação não alcança o Google Fonts (`Failed to fetch Outfit`). Troquei a fonte por uma fonte local **só no ambiente de teste** (arquivo restaurado, não é entregue) e o build **terminou com sucesso**, incluindo as rotas novas `/assinatura`, `/assinatura/[modulo]` e `/configuracoes/modulos-precos`.

**Lógica testada de verdade:** um script executou `moduloDaRota` (22 caminhos, incluindo `/solicitacoes-nif`, que **não** pode herdar a Gestão Acadêmica, `/assinatura`, `/painel`, `/perfil` e `/encarregado`, todos sem módulo), `recursoDaRota`, `diasRestantes`, `situacaoDoPeriodo` (em curso, futuro, terminado, cancelado) e `resumoDoEstado`: todas as verificações passaram.

**Não vi as telas num navegador** (sem navegador neste ambiente): a parte visual (aviso, cartões, modais) foi conferida só por tipos, lint e build. O teste real depende de uma academia sem assinatura, de uma em demonstração e do FPP.

## Como aplicar

1. **Confirme que a base não mudou:** `git diff --stat e5e22f0 HEAD -- src/app src/components src/context src/lib src/types src/layout` . Vazio = pode substituir; se aparecer algum arquivo que esta tarefa altera, não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
3. **Verifique** (abaixo).
4. **Marque como feito** (abaixo).

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

Esperado: `tsc` sem erros; `eslint` com exatamente os 6 problemas antigos e nenhum novo. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte essa alteração. Teste manual sugerido: (1) academia nova → abrir "Gerenciamento" → ver o aviso e as ações desativadas; (2) "Assinatura" → começar a demonstração → o aviso some e `/estudantes/cadastrar` mostra o aviso de recurso excluído; (3) criar secretário sem e-mail → recusado; (4) FPP → alterar um preço com o código recebido.

## Fora de escopo

- **Contratar e pagar um módulo** (botão "Contratar" ativo, cobrança, comprovativo, excedente pago): Parte 10 (Tarefas 142 do `rastreio-backend` e 46 deste repositório). Nesta tarefa o botão aparece desativado.
- **Desativar todos os botões de ação:** só ficam desativados os botões de envio de formulários e os marcados com `data-acao` (a prop `acao` do `Button`). Os demais botões de ação continuam clicáveis e a API recusa com "Serviço indisponível no momento". Marcar os restantes é trabalho de uma tarefa de acabamento, tela a tela, sem risco para a segurança (quem garante é o servidor).
- Ativação e cancelamento manual pelo FPP, histórico por academia para o FPP: Parte 11. Telas de cota de SMS da Comunicação: Parte 23.
- Avisos de fim de período e de limite próximo: Parte 12.

## Marcar como feito

1. `**Estado:** feito`, `(feito)` no título.
2. Secção **Resultado** no fim: um parágrafo curto do que foi efetivamente feito e qualquer desvio.
3. Mover para `src/docs/Tarefas feitas/`, mesmo nome.

## Checklist

- [x] Base conferida
- [x] Pasta copiada por inteiro (11 alterados, 14 novos)
- [x] `npx tsc --noEmit` sem erros
- [x] `npx eslint .` sem problemas novos
- [x] `package.json`, `package-lock.json` e `yarn.lock` sem alteração
- [x] Teste manual feito (aviso, demonstração, secretário sem e-mail, preço do FPP)
- [x] Estado trocado para **feito**, secção **Resultado** adicionada, documento movido para `src/docs/Tarefas feitas/`

## Resultado

Implementada e aplicada em `main` (commit `ee905ca`): aviso de módulo inativo com ações desativadas, "Minha assinatura", planos e preços por módulo e edição dos preços pelo FPP. Documento movido para "Tarefas feitas" na entrega da Tarefa 46 (Parte 10), a pedido, junto com o da Tarefa 141 do `rastreio-backend`. O botão "Contratar", que esta tarefa deixou desativado, ficou ativo na Tarefa 46.
