# (feito) Tarefa 49 — Parte 29: erro na página de assinatura e `CLAUDE.md` do front-end (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `f3f6848` (Tarefa 48), **tirado do zip enviado**: o `git fetch` não funciona no ambiente de validação (repositório privado). A base **não foi comparada com `origin/main`**: o comando de conferência está em "Como aplicar".
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** **qualquer ordem.** A correção do front só **tolera** `null`: funciona com o back-end antigo (que ainda manda `"periodos": null`) e com o novo, o da **Tarefa 145 do `rastreio-backend`** (que passa a mandar `[]`). Ir primeiro o back-end, se possível, para a causa sumir na origem.

---

## Contexto

**Reportado (29-3):** a página de assinatura da academia quebrava com `Uncaught TypeError: Cannot read properties of null (reading 'length')`.

**Causa raiz:** o back-end é em Go e um slice sem elementos e sem inicialização vira `null` no JSON. `GET /academia/modulos` devolvia `"periodos": null` para uma academia sem nenhum período de módulo (o caso de quem ainda não contratou nada), e `MinhaAssinaturaPainel.tsx` faz `dados.periodos.length` (hipótese do plano, confirmada no back-end: `PeriodosDaAcademia` devolvia slice `nil`, Tarefa 145 do `rastreio-backend`). Outras listas do mesmo tipo (`metodos`, `cotacoes`/`linhas`, `planos`, `precos`, `pacotes`, `estados` e a lista de pedidos) tinham o mesmo risco.

**Também pedido (29-2):** o `CLAUDE.md` do front-end, com as regras da interface e as instruções de criação de tarefa nos dois modos (site do Claude e Claude Code).

## Decisões de design

- **Um ponto só.** Em vez de pôr `?? []` em cada componente, a tolerância fica **no serviço**: `modulos-service.ts` passa cada resposta por uma função pura de normalização (`modulos-normalizar.ts`). Os componentes continuam recebendo listas de verdade e não mudaram. É a mesma ideia do back-end (a rede de segurança fica na borda).
- **Funções puras, sem React**, para poderem ser verificadas fora do navegador.
- **O que é opcional continua opcional:** `pacotes` (só a Comunicação tem) continua ausente quando o servidor não manda, e `modulos` continua ausente na rota do administrador que não o traz.
- **Sem framework de testes novo.** O projeto não tem nenhum; adotar um é decisão sua (ver "Fora de escopo"). A verificação foi por script, descrita abaixo.

## O que foi atualizado e onde

**1 arquivo alterado + 3 novos.**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/lib/api/modulos-normalizar.ts` (**novo**) | `lista` (linha 23), `normalizarAssinatura` (37), `normalizarDemonstracao` (51), `normalizarMetodos` (56), `normalizarCotacaoExcedente` (61), `normalizarPedidos` (66) | funções puras que trocam `null`/ausente por `[]` em `estados`, `periodos`, `planos`, `precos`, `pacotes` (quando vier), `metodos`, `linhas` e na lista de pedidos |
| `src/lib/api/modulos-service.ts` | importação (linhas 7 a 13), `minha` (51), `cotarExcedente` (61), `ativarDemonstracao` (65), `metodosPagamento` (69), `listarPedidos` (84) | cada chamada passa a normalizar a resposta antes de devolvê-la; a assinatura de cada função (parâmetros e tipo de retorno) é a mesma |
| `CLAUDE.md` (**novo**) | — | regras da interface (cada uma com o arquivo onde é aplicada), validação mínima, a confirmar, e como criar tarefa nos modos A e B (com os caminhos de `src/docs/`) |
| `src/docs/Tarefas feitas/49 - Parte 29 - Erro na pagina de assinatura e CLAUDE.md do frontend Frontend.md` (**novo**) | — | este documento |

Comportamento resultante: uma academia sem períodos (ou qualquer resposta com lista `null`) vê a página de assinatura normalmente, com as listas vazias, em vez de uma tela quebrada. Nada muda para quem já recebia listas.

## Validação realizada

**Ambiente:** Node 22, `npm ci` do `package-lock.json`.

**Baseline de `main` (zip original):** `npx tsc --noEmit` sem erros; `npx eslint .` com **6 problemas antigos (2 erros, 4 avisos)**:
- `src/app/(full-width-pages)/verificar-email/[token]/page.tsx` 29:7 — erro, `setState` síncrono dentro de efeito;
- `src/components/calendar/Calendar.tsx` 102:13 — erro, função impura durante a renderização;
- `src/app/(painel)/estudantes/cadastrar/SelecaoContextoMassa.tsx` 80:5 e 115:5 — avisos, diretiva `eslint-disable` sem uso;
- `src/layout/AppSidebar.tsx` 187:5 (aviso, diretiva sem uso) e 189:6 (aviso, dependência `closeMobileSidebar` faltando).

**Com a mudança:** `npx tsc --noEmit` **sem erros**; `npx eslint .` com **exatamente os mesmos 6 problemas** (saída comparada com `diff` contra o baseline: idêntica) e nenhum novo.

**Verificação do comportamento (script Node sobre o TypeScript compilado, 10 verificações), todas passando:** uma resposta como a do back-end antigo (`periodos: null`, `estados: null`, `planos: null`, `precos: null`, `pacotes: null`) vira listas vazias e `periodos.length` é `0`; `pacotes` ausente continua ausente e `pacotes` com itens fica intacto; `metodos`, `linhas`, a lista de pedidos e `periodos` da demonstração `null` viram `[]`; a resposta sem `modulos` (rota do admin) continua sem `modulos`; uma resposta boa passa **inalterada**. Contra-prova: sem a normalização, `dados.periodos.length` com `null` lança exatamente `Cannot read properties of null (reading 'length')`. O script **não foi incluído** no pacote (o projeto não tem onde rodá-lo).

**`next build`:** falhou **só** em `Failed to fetch 'Outfit' from Google Fonts` — limitação de rede do ambiente de validação (`fonts.googleapis.com`), não erro de código.

**Não foi possível:** ver a página de assinatura num navegador; a parte visual não foi conferida.

## Falha antiga que não é desta tarefa

Os 6 problemas de `eslint` acima já existiam em `main` e ficaram **idênticos**. Nenhum `package.json`, `package-lock.json` ou `yarn.lock` faz parte desta entrega. (No ambiente de validação, rodar o `npm` reescreveu o `yarn.lock` da cópia de trabalho; essa alteração foi **descartada** e o arquivo **não** vai no pacote. Se acontecer no seu, descarte-a: `git checkout -- yarn.lock`.)

## Como aplicar

1. **Confirme que a base não mudou:**
   ```bash
   git fetch origin main
   git rev-parse origin/main   # esperado: f3f6848... (Tarefa 48)
   git diff --stat f3f6848 origin/main -- src/lib/api/modulos-service.ts
   ```
   Vazio = pode substituir; se aparecer o arquivo, ele mudou depois da base — não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
3. **Verifique** (abaixo).
4. Rode o bloco git do fim da conversa.

**Nenhum arquivo apagado, renomeado ou movido.**

## Verificação

```bash
npm install          # se alterar yarn.lock ou package-lock.json, descarte essa alteração
npx tsc --noEmit
npx eslint .
```

Esperado: `tsc` sem erros; `eslint` com os 6 problemas antigos listados acima e nenhum novo.

## Fora de escopo

- **Framework de testes no front** (Vitest ou outro): decisão sua; hoje o normalizador só foi verificado por script.
- **Mudar os componentes** (`MinhaAssinaturaPainel.tsx`, `modulosPagamento.tsx`, `ModuloAssinaturaPainel.tsx`): não é necessário, pois recebem listas normalizadas.
- **Tarefa 145 do `rastreio-backend`:** a correção na origem (`periodos: []`), a 2B-4 e o `CLAUDE.md` do back-end.
- Qualquer outra tela que leia listas de outro serviço: a normalização cobre só os serviços de módulos e assinatura; se outra tela mostrar o mesmo erro, o padrão é o de `modulos-normalizar.ts`.

## Resultado

Erro da página de assinatura corrigido na borda do front (`modulos-normalizar.ts` aplicado em `modulos-service.ts`) e, em paralelo, na origem (Tarefa 145 do `rastreio-backend`); `CLAUDE.md` do front-end criado com as regras da interface e as instruções de criação de tarefa nos dois modos. `tsc` limpo, `eslint` idêntico ao baseline, comportamento verificado por script. Desvio: sem teste automatizado dentro do repositório, por não haver framework.

## Checklist

- [x] Base conferida (do zip; comando de conferência fornecido)
- [x] Arquivos copiados (1 alterado, 3 novos)
- [x] `tsc --noEmit` sem erros; `eslint .` idêntico ao baseline
- [x] Estado trocado para **feito**, seção **Resultado** adicionada, documento em `src/docs/Tarefas feitas/`
