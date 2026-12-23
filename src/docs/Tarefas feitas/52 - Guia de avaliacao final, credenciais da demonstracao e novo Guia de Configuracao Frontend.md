# (feito) Tarefa 52 — Guia de avaliação final, credenciais da demonstração e novo Guia de Configuração (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `9b430e7` (Tarefa 51)
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** **depende da Tarefa 148 do `rastreio-backend` já em produção** (demonstração com cadastro, credenciais pendentes e guia de avaliação final). Sem ela: as três telas novas recebem `404` e mostram a mensagem de erro; o Guia de Configuração do superior mostra o passo novo sempre como "não enviado", porque o campo `guia-avaliacao-final` ainda não vem da API.

---

## Contexto

Urgência fora dos planos: uma instituição de ensino superior quer agendar uma demonstração gratuita. Esta é a parte de **frontend da 1ª entrega** (a segunda entrega de frontend, de navegação por módulos e `/assinatura`, vem depois, como combinado):

1. **Guia de Configuração** reordenado e atualizado: generalista (só as configurações gerais para a academia usar a plataforma) e na **ordem de dependência** (o que não depende de nada primeiro).
2. **Guia de avaliação final** (PDF só de leitura): a academia superior o envia na página **Avaliações Finais**, com uma explicação curta; o Guia de Configuração aponta para essa mesma página; qualquer administrador baixa numa página nova, no grupo Avaliações, identificando a academia.
3. **Credenciais da demonstração:** página `/estudantes/credenciais`, que abre **com ou sem o módulo pago**, mostra o caso e só deixa enviar quando a Gestão Acadêmica está paga.

Achados relevantes ao ler o código:

- O frontend bloqueava a página `/estudantes/cadastrar` na demonstração (recurso `cadastro_estudantes`). Como a Tarefa 148 passou a excluir só o **envio de credenciais**, o mapeamento página → recurso ficou vazio e os tipos mudaram.
- O e-mail obrigatório para professor e secretário na demonstração já existe no backend e no formulário; nada a mudar aqui.

## O que foi atualizado e onde

**10 arquivos alterados + 8 novos.**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/hooks/useAcademiaConfiguracaoStatus.ts` | `ConfiguracaoGuiaStepId` (linha 9) e `buildSteps` (32) | Nova ordem: e-mail → ano letivo → guia de avaliação final (só superior) → cursos → matérias → turmas → estudantes → estudantes nas turmas. Saem "Criar categorias de nota" e "Criar regras de avaliação final". O passo do guia aponta para `/avaliacoes/avaliacoes-finais`. "Cadastrar estudantes ou aprovar solicitações de matrícula" vira "Cadastrar estudantes" (a matrícula pública foi removida na Tarefa 38). Comentário explica a ordem de dependência |
| `src/types/api.ts` | `ConfiguracaoStatusResponse` (linha 2257) | `steps['guia-avaliacao-final']`; `categorias-superiores` e `regras-superiores` marcados como obsoletos (a API os mantém até a Parte 3 do Plano 2) |
| `src/types/guias-credenciais.ts` (**novo**) | — | Tipos do guia (versão, resposta da academia, linha do administrador) e das credenciais pendentes (informações, itens, resultado do envio) |
| `src/lib/api/guias-credenciais-service.ts` (**novo**) | — | `guiaAvaliacaoFinalService` (obter, enviar, baixar), `guiasAvaliacaoFinalAdminService` (listar, baixar) e `credenciaisPendentesService` (obter, enviar) |
| `src/lib/api/index.ts` | exportações (linha 24) | Exporta os três serviços novos |
| `src/components/avaliacoes/GuiaAvaliacaoFinalAcademia.tsx` (**novo**) | — | Bloco na página Avaliações Finais da academia: explicação, seleção do PDF (só PDF, até 10 MB), envio, versões com "atual" e download de cada versão. **Sem modal.** Só aparece no ensino superior; também exporta `baixarBlob`, `formatarTamanho` e `formatarDataHora` usados pelas páginas novas |
| `src/app/(painel)/avaliacoes/avaliacoes-finais/PageContent.tsx` | renderização (linha 29) | Mostra o bloco do guia acima da lista de avaliações, para a academia |
| `src/app/(painel)/avaliacoes/guias-avaliacao-final/page.tsx` e `PageContent.tsx` (**novos**) | — | Página só para administradores: lista a versão atual de cada academia (nome, código, versão, arquivo, data), busca e botão de baixar o PDF |
| `src/app/(painel)/estudantes/credenciais/page.tsx` e `PageContent.tsx` (**novos**) | — | Página `/estudantes/credenciais`: aviso do estado (demonstração até a data, sem módulo, ou módulo pago), lista das pendências, botão "Enviar credenciais" ativo só quando o servidor diz `pode_enviar`, resultado do envio (enviadas e falhas) |
| `src/layout/AppSidebar.tsx` | itens (linhas 145 e 88) e filtros (408 e 418) | "Guias de avaliação final" no grupo Avaliações (só administrador) e "Credenciais" no grupo Estudantes (só academia) |
| `src/lib/route-guards.ts` | linhas 72 e 353 | `/estudantes/credenciais` só para a conta da academia; `/avaliacoes/guias-avaliacao-final` só para administrador |
| `src/lib/perfil-efetivo-regras.ts` | linha 24 | Secretário abre a página de credenciais só com `estudantes.credenciais` |
| `src/types/modulos.ts` | `RecursoModulo` (linha 12) | Passa a ser só `envio_credenciais_estudantes` |
| `src/lib/modulos/rotas.ts` | `RECURSO_DA_PAGINA` (45) e `NOME_DO_RECURSO` (68) | Sem página bloqueada por recurso; nome novo do recurso |
| `CLAUDE.md` | regras 15 e 16 | Registra a demonstração com credenciais pendentes e o guia de avaliação final |
| `src/docs/Tarefas feitas/52 - …md` (**este documento, novo**) | — | — |

### Comportamento resultante

- **Academia de ensino superior:** em Avaliações → Avaliações Finais vê o bloco "Guia de avaliação final" (envia o PDF; cada envio cria uma versão; baixa as anteriores). No Guia de Configuração o passo "Enviar o guia de avaliação final" fica concluído com a primeira versão. Escola não vê o bloco.
- **Administrador (qualquer papel):** Avaliações → Guias de avaliação final lista as academias que enviaram e baixa o PDF.
- **Academia na demonstração:** cadastra estudantes normalmente; em Estudantes → Credenciais vê as pendências e que o envio só abre com a Gestão Acadêmica paga (com atalho para Assinatura). Com a Gestão paga, o botão envia e mostra quantas foram enviadas e quantas falharam (as que falharam continuam pendentes).
- **Secretário:** vê as páginas novas só com as permissões correspondentes (o servidor continua a decidir).
- Decisão de UI: formulários sem modal (regra pedida para o projeto); o estilo reaproveita os cartões, tabelas e tokens de cor já usados nas páginas de avaliações e de solicitações de NIF.

## Validação realizada

Ambiente: Node 22, dependências instaladas com `npm ci` (o `yarn.lock` foi tocado pela instalação e **restaurado**).

- `npx tsc --noEmit` → sem erros, com a mudança aplicada.
- `npx eslint .` (formato JSON, comparado arquivo a arquivo): baseline de `main` = 366 arquivos analisados, **6 mensagens (2 erros e 4 avisos, todos antigos)**; com a mudança = 373 arquivos (os 7 de código novos), **as mesmas 6 mensagens, sem nenhuma nova**. Os antigos são: `verificar-email/[token]/page.tsx` (setState em efeito, erro), `calendar/Calendar.tsx` (`Date.now` na renderização, erro), 2 avisos em `estudantes/cadastrar/SelecaoContextoMassa.tsx` e 2 em `layout/AppSidebar.tsx` (diretiva de eslint sem uso e dependência de hook).
- Regra de permissão do secretário executada de verdade (sem rede): a página de credenciais exige `estudantes.credenciais`; só com `estudantes.ver` não abre; com `estudantes.credenciais` abre; `/estudantes` continua com `estudantes.ver`.
- **Não foi feito:** `next build` (pesado e depende de rede para fontes) e **ninguém abriu as telas num navegador**. As telas foram validadas por tipos e lint e pelos contratos da API; a parte visual (espaçamentos, modo escuro, celular) precisa de uma olhada sua antes do deploy.

## Como aplicar

1. **Confirme que a base não mudou:** `git diff --stat 9b430e7 HEAD -- <arquivos que serão substituídos>`. Vazio = pode substituir; se aparecer algum arquivo, ele mudou depois da base — não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos. Nenhum arquivo a apagar, mover ou renomear.
3. **Verifique** (abaixo) e faça o deploy **depois** da Tarefa 148 do `rastreio-backend`.

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
```

Esperado: `tsc` sem erros; `eslint` com exatamente as 6 mensagens antigas listadas acima. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte essa alteração (`git checkout yarn.lock package-lock.json`).

## Fora de escopo

- **Entregas seguintes (frontend):** barra lateral e navegação por módulos; melhorias de `/assinatura` e subtelas (título "Assinatura — Módulo de {nome}", cards clicáveis, regras de cobrança, excedente/histórico/pedidos como subtelas, recursos do módulo); gestão de módulos em `/modulos`; botão "voltar" no modelo único; formulários sem modal (cadastro de professor e secretário em subtela, checkboxes melhores); desabilitar anulação/cancelamento de cobrança; solicitação de cadastro de academia; vínculo de turma na gestão de turma.
- **Páginas antigas de configuração** (`/configuracoes/regras-avaliacao-final` e `/configuracoes/categorias-nota`) **continuam existindo**; saem na Parte 3 do Plano de Atualizações 2 (próxima tarefa do backend, que remove o código da configuração).
- O botão "reenviar credenciais" nas telas de estudante continua igual: na demonstração o servidor responde `403` e a tela mostra a mensagem de erro padrão. Um aviso próprio ali pode entrar na entrega de navegação.

## Marcar como feito

Já feito: este documento nasce em `src/docs/Tarefas feitas/` com `Estado: feito`.

## Resultado

O Guia de Configuração ficou generalista e na ordem de dependência, com o passo de avaliação final do superior trocado pelo envio do guia em PDF. Foram criadas a área do guia na página Avaliações Finais, a página de guias para administradores e a página de credenciais da demonstração, com os tipos, serviços, rotas, menu e permissões do secretário. Sem desvios do pedido; a parte visual ainda precisa ser vista num navegador.

## Checklist

- [ ] Base conferida
- [ ] Pasta copiada por inteiro (10 alterados + 8 novos, contando este documento)
- [ ] `npx tsc --noEmit` sem erros
- [ ] `npx eslint .` sem problemas novos (só as 6 mensagens antigas)
- [ ] `package.json`, `package-lock.json` e `yarn.lock` intactos
- [ ] Tarefa 148 do `rastreio-backend` já em produção
