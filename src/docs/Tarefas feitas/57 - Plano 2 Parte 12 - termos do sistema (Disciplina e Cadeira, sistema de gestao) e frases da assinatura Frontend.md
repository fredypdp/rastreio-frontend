# (feito) Tarefa 57 — Plano 2, Parte 12: termos do sistema (Disciplina/Cadeira, "sistema de gestão") e frases da assinatura (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `52ade5b` (Tarefa 56)
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** sem dependência obrigatória da Tarefa 154 do `rastreio-backend` (o nível da academia já vem no perfil que o front-end lê). Recomendado o back-end primeiro: as mensagens de erro da API já chegam com o mesmo termo.

---

## Contexto

Pedido da Parte 12 do `Plano de Atualizações 2.md`: **"matéria disciplinar"/"matéria" vira "Disciplina"** (escola e estudante do nível escolar) **ou "Cadeira"** (ensino superior), **"plataforma de gestão" vira "sistema de gestão"**, e saem do front-end das academias as frases que explicam regra interna ao cliente. Medido na base: 439 ocorrências de texto visível em 43 arquivos (identificadores como `materiaId` e rotas como `/academia/materia` não contam e **não mudam**); "plataforma de gestão" na landing, nos metadados, no JSON-LD, na imagem de compartilhamento e no `llms.txt`.

## Decisões de design

1. **O termo vem do nível da academia, nunca fixo na tela.** `lib/termos.ts` e o hook `useTermos` leem o nível do perfil (cookie `user`): academia, secretário e professor (`user.academia.nivel`), estudante e encarregado com educando (`user.estudante.academia_info.nivel`). Sem academia (administrador): **"Disciplina/Cadeira"**.
2. **A troca nas telas foi feita por *codemod* sobre a árvore do TypeScript**, não por busca e substituição: só mexe em texto visível (literais de texto com espaço ou com a forma acentuada/capitalizada, texto JSX, trechos de *template*), troca **apenas a palavra** por `termos.disciplina`/`termos.Disciplinas` etc., não toca em dados interpolados (um nome de disciplina que um usuário digitou nunca é reescrito), nem em identificadores, chaves de objeto, tipos ou rotas. O hook entra no componente (ou hook) mais próximo. Resultado: 162 pontos em 23 arquivos.
3. **Onde o texto nasce fora de componente** (rótulos de menu, lista de regras da avaliação final, passos do guia, título de notificação, modelos Excel, texto de faltas), o glossário é aplicado **na hora de mostrar** (`useAplicarTermos`) ou recebe o nível do contexto que já existia (modelos Excel). Os rótulos de página e os títulos de metadados do servidor usam "Disciplinas/Cadeiras", porque não há usuário ali.
4. **Frases removidas do `/assinatura`:** "O período que contratar guarda o preço do momento do pedido. Se já tem um período pago em curso, o novo soma-se ao fim dele." (a Parte do plano que cobre os testes de prazo já previa a saída) e, em "Regras de cobrança", "Se o preço mudar depois, o período já contratado não muda." O resto dos textos foi lido: o que sobra explica o que o cliente precisa saber (limite, excedente, prazos, o que cada pedido faz).
5. **"Plataforma" sozinha não mudou** (a confirmar, como no plano); só a expressão "plataforma de gestão".

## O que foi atualizado e onde

**43 arquivos alterados (um é o `CLAUDE.md`, com a regra 25) + 5 novos de código; este documento é o sexto arquivo novo.**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/lib/termos.ts` (**novo**) | `termosDisciplina` (l.42), `nivelDoPerfil` (l.49), `aplicarTermos` (l.67), `aplicarSistemaDeGestao` (l.82) | glossário: quatro formas do termo por nível; aplica o termo a um texto sem tocar `materia_id`, `/academia/materia` nem "material" (espelha `internal/termos` do back-end) |
| `src/hooks/useTermos.ts` (**novo**) | `useTermos` (l.12), `useAplicarTermos` (l.23) | termos do usuário logado; função que aplica o glossário a um texto de fora |
| `src/lib/termos.test.ts`, `src/hooks/useTermos.test.tsx`, `src/lib/termos.guarda.test.ts` (**novos**) | — | 5 + 4 + 1 testes: níveis, caixa e plural, identificadores intactos, hook por perfil (superior, escola, estudante, administrador) e o guarda dos termos antigos |
| `src/components/paineis/MateriaPainel.tsx`, `SumarioPainel.tsx`, `CursosPainel.tsx` | componentes e mensagens de formulário | "Matéria" → termo do nível (título, botões em lote, validações, contagens) |
| `src/components/notas/NotasAcademia.tsx`, `NotasAdmin.tsx`, `NotasEstudante.tsx`; `src/components/faltas/FaltasAcademia.tsx`, `FaltasAdmin.tsx`, `FaltasEstudante.tsx`; `src/components/avaliacoes/AvaliacoesFinais{Academia,Admin,Estudante}.tsx`; `src/components/dashboard/PainelDashboard.tsx`; `src/components/contas/{SeletorDisciplinas,ProfessoresDaTurma}.tsx`; `src/components/professor/LancamentoProfessor.tsx`; `src/app/(painel)/professor/PageContent.tsx`, `professor/lancar-{notas,faltas}/Selecao*.tsx`; `src/app/(painel)/professores/PageContent.tsx`; `src/app/(painel)/testes/PageContent.tsx` | cabeçalhos, estados vazios, filtros, rótulos | o termo do nível no lugar de "matéria" |
| `src/layout/AppSidebar.tsx` | `AppSidebar` | itens e subitens do menu passam por `useAplicarTermos` |
| `src/lib/paginas.ts` | linhas 144 e 145 | rótulo e subitem "Matérias Disciplinares" → "Matérias" (o menu aplica o termo) |
| `src/components/header/NotificationDropdown.tsx` | `DetailModal`, `NotifItem` | título da notificação pelo glossário |
| `src/hooks/useAcademiaConfiguracaoStatus.ts` | `base` (l.36) e passo "Criar matérias" | passos do guia de configuração pelo nível |
| `src/app/(painel)/configuracoes/AvaliacaoFinalRulesSection.tsx` | `RuleFormulaBlock` | regras da avaliação final pelo nível |
| `src/components/faltas/ConfiguracaoFaltas.tsx` | resumo da reprovação por faltas | pelo nível |
| `src/app/(painel)/configuracoes/AdminSection.tsx` | linha 80 | "disciplina/cadeira" (administrador) |
| `src/app/(painel)/gerenciamento/layout.tsx`, `materias/page.tsx`, `materias-disciplinares/page.tsx` | `metadata` | "Disciplinas/Cadeiras" (servidor, sem usuário) |
| `src/app/(painel)/professor/lancar-notas/notasTemplate.ts`, `lancar-faltas/faltasTemplate.ts` | cabeçalho e instruções do modelo Excel | termo pelo `contexto.nivel` já existente |
| `src/components/paineis/ModuloAssinaturaPainel.tsx` | texto abaixo dos planos | frase removida; só resta o aviso do pedido em aberto |
| `src/components/paineis/assinatura/RegrasDeCobrancaPainel.tsx` | seção "Planos e prazos" | frase da proteção de preço removida |
| `src/components/landing/LandingContent.tsx`, `LandingJsonLd.tsx`; `src/data/landing.ts`; `src/app/page.tsx`; `src/app/opengraph-image.tsx`; `public/llms.txt` | descrição, palavras-chave, JSON-LD, imagem de compartilhamento | "plataforma de gestão" → "sistema de gestão" |
| `src/components/contas/SeletorDisciplinas.test.tsx` | 4 asserções | textos novos ("disciplinas/cadeiras" sem academia) |

## Validação realizada

Node com `npm ci` limpo; `main` @ `52ade5b` como baseline.

- Baseline de `main`: Vitest **18 arquivos, 104 testes** verdes.
- Com a mudança: `npx tsc --noEmit` **sem erros**; `npx eslint src` **sem avisos**; `npx vitest run` **21 arquivos, 114 testes** verdes (10 testes novos).
- O teste-guarda reprova "plataforma de gestão" e "matéria disciplinar" em texto visível (comentários e testes ficam de fora). Ele **achou** dois pontos que a varredura inicial não pegou (os passos do guia de configuração e o rótulo de página em `paginas.ts`), já corrigidos.
- `next build`: **não foi possível concluir no ambiente de validação** (o build baixa a fonte Outfit do Google Fonts e o sandbox não alcança a rede); `tsc` e `eslint` cobrem o mesmo código.
- **Não conferido em navegador** (como nas tarefas anteriores): o texto de cada tela deve ser lido por quem conhece o fluxo, em uma conta escolar e em uma de ensino superior.

## Falha antiga que não é desta tarefa

Nenhuma. (A regra 21 do `CLAUDE.md` e o comentário de `lib/regras-em-revisao.ts` ainda citam "Parte 12 do Plano 2"; hoje essa revisão é a **Parte 28**. A correção já está no plano como item da Parte 33, e não foi feita aqui.)

## Como aplicar

1. **Confirme que a base não mudou:** `git diff --stat 52ade5b HEAD -- <arquivos que serão substituídos>`. Vazio = pode substituir; se aparecer algum arquivo, ele mudou depois da base: não substitua e avise.
2. **Copie** a pasta `rastreio-frontend/` para a raiz do repositório, mantendo os caminhos.
3. **Verifique** (abaixo).

## Verificação

```bash
npx tsc --noEmit
npx eslint src
npx vitest run
```

Esperado: sem erros nos dois primeiros e 21 arquivos / 114 testes no terceiro.

## Fora de escopo

- **Textos da API, e-mails, SMS e PDFs:** Tarefa 154 do `rastreio-backend`.
- **Conferir em navegador** cada tela com uma conta escolar e uma de ensino superior (a validação visual é do usuário).
- **A palavra "plataforma" sozinha** (a confirmar).
- **Plural com sufixo manual** (`{termos.disciplina}s` quando só há "Disciplina/Cadeira", o caso do administrador, sai "disciplina/cadeiras"): só aparece em telas de administração sem academia; fica para a revisão visual.
- **Comentários e a documentação interna** que ainda dizem "matéria".

## Resultado

Todo texto visível pelo qual o usuário passa usa "Disciplina" (escola), "Cadeira" (superior) ou "Disciplina/Cadeira" (administrador), pelo nível da academia, sem tocar em campos, rotas ou identificadores; "plataforma de gestão" virou "sistema de gestão" na landing, nos metadados, no JSON-LD, na imagem de compartilhamento e no `llms.txt`; as duas frases de regra interna saíram do `/assinatura`; um teste-guarda impede a volta dos termos antigos. 

## Checklist

- [x] Base conferida (`52ade5b`)
- [x] Arquivos copiados (43 alterados, 5 novos de código)
- [x] `tsc` e `eslint` limpos; Vitest 21 arquivos / 114 testes
