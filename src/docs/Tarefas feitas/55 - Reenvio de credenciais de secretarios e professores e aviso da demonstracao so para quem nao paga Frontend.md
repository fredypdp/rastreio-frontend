# (feito) Tarefa 55 — Reenvio de credenciais de secretários e professores e demonstração só para quem não paga (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `107287b` (Tarefa 54)
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** depende da **Tarefa 152 do `rastreio-backend`** (API 7.6.0) já em produção. Sem ela, o botão "Reenviar credenciais" recebe 404 (as rotas `POST /secretarios|professores/:id/credenciais/reenviar` não existem) e a recusa da demonstração para quem já paga continua sem o código novo. **Vai depois do back-end.**

---

## Contexto

- **Parte 28 do `Plano de Atualizações 1.md`.** Em Secretários e Professores, quando o SMS das credenciais falhava, a tela dizia "exclua esta conta e crie-a de novo". Agora cada conta **ativa** tem **"Reenviar credenciais"**, e as duas listas mostram **"Credenciais pendentes"** enquanto a pessoa não trocou a senha temporária (`deve_alterar_senha`, que a API já devolvia). O botão do **encarregado** não entra: não existe a página Encarregados (é a Parte 15 do Plano 2, que já ganhou esse botão no plano). O serviço dele, porém, já está pronto.
- **Parte 30 do `Plano de Atualizações 2.md`.** A demonstração passa a ser só para quem não paga. O painel já escondia o botão com `disponivel = false`, mas (a) o aviso "a demonstração já foi usada" dependia só de `usada`, e (b) uma tela aberta antes de um pagamento ainda mostrava o botão e, ao clicar, recebia o 409 novo sem recarregar.

## O que foi atualizado e onde

**15 arquivos alterados + 9 novos** (o 9º novo é este documento).

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/lib/contas/reenvio-credenciais.ts` (**novo**) | `canalPrevisto` (26), `textoConfirmacaoReenvio` (34), `feedbackDoReenvio` (55), `textoErroDoReenvio` (69), `ehReenvioIndisponivel` (77) | Funções puras: canal que o servidor vai usar (secretário: e-mail se tem e-mail, senão SMS; professor: SMS, e-mail na demonstração; encarregado: SMS), texto da confirmação, resultado do reenvio (envio que falhou **não** é erro de rede: a senha foi redefinida e a conta continua ativa) e leitura dos erros do servidor |
| `src/lib/api/contas-service.ts` | `secretarioService.reenviarCredenciais` (67), `professorService.reenviarCredenciais` (109), `encarregadoService.reenviarCredenciais` (158) | Três chamadas novas `POST …/credenciais/reenviar`; a do encarregado ainda sem tela |
| `src/types/api.ts` | `CredenciaisEnvio.motivo` (1115) | Acrescenta `canal_email_indisponivel` |
| `src/app/(painel)/secretarios/PageContent.tsx` | import (18); `reenviandoId` (51); `reenviar` (160); badge (240–241); botão (254) | Botão "Reenviar credenciais" só na conta **ativa**, com confirmação que diz o canal; indicador "Credenciais pendentes"; recarrega a lista **antes** de avisar |
| `src/app/(painel)/professores/PageContent.tsx` | import (28); `reenviandoId` (72); `reenviar` (157); badge (258–259); botão (272) | O mesmo para professores, visível a quem tem `professores.gerir` |
| `src/components/contas/AvisoCredenciaisConta.tsx` | componente inteiro | Diz o canal verdadeiro (SMS ou e-mail); no envio que falhou, a conta continua ativa e o caminho é "Reenviar credenciais", **nunca** excluir e recriar; texto próprio para e-mail não configurado |
| `src/lib/modulos/demonstracao.ts` | `CODIGO_DEMONSTRACAO_COM_PLANO_PAGO` (19); `ehDemonstracaoIndisponivelComPlanoPago` (22); `mostrarAvisoDemonstracaoJaUsada` (31) | Reconhece o 409 novo; o aviso "já foi usada" só vale para quem de fato usou (com servidor anterior à 7.6.0 mantém a regra antiga) |
| `src/types/modulos.ts` | `AssinaturaResponse.data.demonstracao` (116–126) | Campos opcionais `plano_pago_em_curso` e `motivo_indisponivel` |
| `src/components/paineis/MinhaAssinaturaPainel.tsx` | `comecarDemonstracao` (47); aviso (114) | No 409 novo, mostra a mensagem do servidor e **recarrega** (o botão some); o aviso usa a função nova |
| `src/components/paineis/assinatura/RegrasDeCobrancaPainel.tsx` | seção "Demonstração gratuita" (73) | Uma linha: é só para quem ainda não paga |
| `src/context/SidebarContext.tsx` | `closeMobileSidebar` (78–81) | **Correção do `eslint` antigo:** a função passa a ser estável (`useCallback`). O `AppSidebar` a usa como dependência do efeito que fecha o menu mobile a cada rota; com identidade nova a cada render o menu fecharia a cada render e nunca abriria |
| `src/layout/AppSidebar.tsx` | efeito da rota (38–42); medida do mobile (52–55, 73) | Dependência do efeito corrigida (`closeMobileSidebar`); no desktop a medida é **derivada** (`isDesktop ? null : medidaMobile`) em vez de `setState` dentro do efeito |
| `src/app/(full-width-pages)/verificar-email/[token]/page.tsx` | `DETALHES_TOKEN_INVALIDO` (18); estado inicial (32–34); efeito (37) | Sem token, a página **nasce** em erro ("Token Inválido") por estado inicial derivado, em vez de `setState` síncrono no efeito; o efeito só verifica quando há token |
| `src/components/calendar/Calendar.tsx` | `eventosIniciais` (23); estado (40); `id` do evento novo (87) | Eventos de exemplo pelo inicializador do estado (sem `setState` no efeito); id do evento novo por `crypto.randomUUID()` (era `Date.now()`, impuro). O componente não é importado em nenhum lugar |
| `src/app/(painel)/estudantes/cadastrar/SelecaoContextoMassa.tsx` | efeito que zera o contexto (79–81) e `useMemo` (113) | Removidas duas diretivas `eslint-disable` sem efeito |
| `CLAUDE.md` | regra 24 (nova) e regra 15 | Regra do reenvio e da demonstração só para quem não paga |
| `src/lib/contas/reenvio-credenciais.test.ts` (**novo**) | 10 testes | Canal previsto, confirmação, resultado e erros |
| `src/lib/modulos/demonstracao.test.ts` (**novo**) | 5 testes | O 409 novo e o aviso "já foi usada" (quem apenas paga não o vê; servidor antigo) |
| `src/components/contas/AvisoCredenciaisConta.test.tsx` (**novo**) | 4 testes | Canal verdadeiro; falha de envio manda reenviar e nunca excluir |
| `src/app/(painel)/secretarios/PageContent.test.tsx` (**novo**) | 5 testes | Confirmação por SMS ou e-mail, cancelar, envio que falhou, conta desativada |
| `src/app/(painel)/professores/PageContent.test.tsx` (**novo**) | 5 testes | Academia, demonstração (e-mail), erro 429, secretário com e sem `professores.gerir`, conta desativada |
| `src/context/SidebarContext.test.tsx` (**novo**) | 1 teste | `closeMobileSidebar` mantém a identidade entre renders (com reversão: sem `useCallback` o teste falha) |
| `src/app/(full-width-pages)/verificar-email/[token]/page.test.tsx` (**novo**) | 2 testes | Sem token nasce em erro e não chama o servidor; com token verifica e mostra o sucesso |
| `src/docs/Tarefas feitas/55 - …md` (**novo**) | — | Este documento |

## Comportamento resultante

- **Academia:** vê "Reenviar credenciais" em cada secretário e professor ativo. A confirmação diz se vai por SMS ou e-mail e avisa que a senha atual e as sessões abertas deixam de valer. Se o envio falha, aparece que a senha foi redefinida, que a conta continua ativa e que dá para tentar de novo; nada é excluído.
- **Secretário:** em Professores, só vê o botão com `professores.gerir`. Secretários é página reservada à academia.
- **Demonstração:** quem já paga não vê o botão da demonstração nem "já foi usada" (se nunca a usou). Quem a usou continua vendo o aviso.
- **Erros do servidor** (10 minutos entre reenvios, conta desativada, sem e-mail na demonstração) aparecem com a mensagem do próprio servidor.

## Validação realizada

- **Base (`107287b`):** `npx tsc --noEmit` sem erros; `npx vitest run` com 9 arquivos e 60 testes; `npx eslint .` com **2 erros e 4 avisos já existentes**.
- **Com a mudança:** `tsc` sem erros; `vitest` com **16 arquivos e 92 testes passando** (32 novos); **`eslint .` sem nenhum problema** (saída 0). Os 2 erros e os 4 avisos antigos foram **corrigidos** em vez de ficarem em silêncio (linhas do quadro acima). Cada correção preserva o comportamento; a única com risco real (`closeMobileSidebar` instável) tem teste com reversão.
- **O teste de tela achou um defeito meu, já corrigido:** `carregar()` limpa o erro, então o aviso "envio falhou" sumia logo depois de aparecer. O `reenviar` agora recarrega a lista primeiro e avisa depois (teste "envio que falhou" das duas páginas).
- **`next build` não pôde ser validado:** falha só por não alcançar `fonts.googleapis.com` (limitação de rede do ambiente de validação, não erro de código).
- **A parte visual não foi vista num navegador**: os testes de tela usam o serviço simulado, não o servidor real. Vale abrir o menu mobile e a página de verificação de e-mail uma vez, já que o `eslint` mexeu nelas.

## Como aplicar

1. **Confirme que a base não mudou** (vazio = pode substituir; se aparecer algum arquivo, ele mudou depois da base: não substitua e avise):

   ```bash
   git fetch origin main
   git rev-parse --short origin/main      # esperado: 107287b
   git diff --stat 107287b origin/main -- CLAUDE.md src/app src/components src/lib src/types
   ```

2. **Copie** a pasta `rastreio-frontend/` do pacote para a raiz do repositório, mantendo os caminhos. Nenhum arquivo é apagado, renomeado ou movido.
3. **Verifique** (abaixo).
4. **Rode o bloco git** da resposta.

## Verificação

```bash
npm install
npx tsc --noEmit
npx eslint .
npx vitest run
```

`tsc` sem erros; `eslint` sem nenhum problema; `vitest` com 92 testes passando. Se `npm install` alterar `yarn.lock` ou `package-lock.json`, descarte essa alteração.

## Fora de escopo

- **Cadastro do secretário por e-mail** (o formulário ganha a dica do e-mail): **Parte 31 do `Plano de Atualizações 2.md`**.
- **Botão do encarregado** (Parte 15 do Plano 2, página Encarregados): o serviço `encarregadoService.reenviarCredenciais` já existe.
- Reenvio em Estudantes (já existia, Tarefa 123 do `rastreio-backend`).
- Escolher o canal ou editar o e-mail na própria confirmação; reenvio em lote.

## Resultado

Botão "Reenviar credenciais" e indicador "Credenciais pendentes" em Secretários e Professores, aviso de cadastro corrigido (a conta nunca precisa ser excluída e recriada), e a demonstração tratada como "só para quem não paga" no painel de assinatura. Desvio: nenhum em relação ao pedido; o botão do encarregado fica para a Parte 15.
