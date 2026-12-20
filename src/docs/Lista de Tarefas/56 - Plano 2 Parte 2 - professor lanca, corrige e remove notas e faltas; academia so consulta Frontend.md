# Tarefa 56 — O professor lança, corrige e remove notas e faltas; a academia só consulta (frontend)

**Estado:** pendente (implementada e validada; passa a "feito" depois de aplicada)
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `25ddce0` (Tarefa 55)
**Entrega:** arquivos completos e atualizados na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório, mais a lista de arquivos a apagar
**Ordem de deploy:** **junto com a Tarefa 153 do `rastreio-backend`.** Este front-end chama `/professor/notas`, `/professor/faltas` e `/professor/categorias-nota`, que só existem na Tarefa 153; sem ela o lançamento do professor responde 404. O front-end antigo, por sua vez, quebra com o backend novo (as rotas da academia deixam de existir).

---

## Contexto

Parte 2 do Plano de Atualizações 2. Hoje a academia lança e corrige notas e faltas (`/notas/lancar`, `/faltas/lancar` e os botões "Corrigir" das telas de consulta). Passa a ser só do professor, na tela dele (`/professor`, "Minhas turmas"), com subtelas (regra 17: formulário em subtela, não em modal). **O lançamento em massa por planilha Excel não foi removido: mudou de dono** (da academia para o professor), em `/professor/lancar-notas` e `/professor/lancar-faltas`. A academia e o secretário só consultam. A tela do professor mostra, depois de cada gravação, que a avaliação final é recalculada automaticamente.

## O que foi atualizado e onde

**9 arquivos alterados, 32 novos (24 deles são as planilhas movidas de `notas/lancar` e `faltas/lancar`, 6 com adaptação) e 28 a apagar (as duas pastas antigas).**

| Arquivo | Onde | O que mudou |
| --- | --- | --- |
| `src/components/professor/LancamentoProfessor.tsx` (**novo**) | `LancarNotasSubtela`, `LancarFaltasSubtela`, `CorrigirRegistroSubtela` | subtelas para lançar (tabela com todos os estudantes da turma; um só vai direto, vários vão em lote assíncrono com o progresso e os erros por linha), corrigir (motivo obrigatório) e remover (confirmação + motivo) |
| `src/components/professor/LancamentoProfessor.test.tsx` (**novo**) | — | 9 testes: períodos, categorias, envio direto e erro do servidor, faltas, corrigir com motivo, remover com confirmação, quantidade mínima |
| `src/app/(painel)/professor/PageContent.tsx` | `PageContent`, `TabelaSimples` | botões "Lançar notas" e "Lançar faltas", coluna "Corrigir" em cada nota e falta, mensagem de sucesso, categorias carregadas de `GET /professor/categorias-nota`; o texto "Consulta apenas" saiu |
| `src/lib/api/contas-service.ts` | `professorAreaService` | `categoriasNota`, `sumarios`, `registrarNota`, `corrigirNota`, `removerNota`, `registrarNotasEmLote`, `registrarFalta`, `corrigirFalta`, `removerFalta`, `desvincularSumarioFalta`, `registrarFaltasEmLote` (todas em `/professor/...`) |
| `src/lib/api/services.ts` | `academiaService` | as escritas de nota e falta (e os lotes) saíram; a academia não as tem mais |
| `src/types/contas.ts` | `MeuVinculoProfessor`, `CategoriaNotaProfessor` | `materia_periodo` e `materia_tipo`; tipo da categoria |
| `src/components/notas/NotasAcademia.tsx` | tabela de notas, `ModalCorrigirNota` | só consulta: sai o botão "Lançar notas", a correção e o modal |
| `src/components/faltas/FaltasAcademia.tsx` | tabela de faltas, `ModalCorrigirFalta` | só consulta: saem "Lançar faltas", a coluna Ações, a correção e o desvincular |
| `src/lib/paginas.ts`, `src/lib/paginas.test.ts` | entradas do manifesto | saem `/notas/lancar` e `/faltas/lancar`; entram `/professor/lancar-notas` e `/professor/lancar-faltas` (só professor, módulo gestão acadêmica); teste-guarda reescrito |
| `src/app/(painel)/testes/PageContent.tsx` | `gerarNotas`, `gerarFaltas` | a ferramenta de semear dados entra com a conta da academia, que não lança mais: avisa que entre como professor |
| `src/app/(painel)/professor/lancar-notas/*` e `.../lancar-faltas/*` | **movidos** de `notas/lancar` e `faltas/lancar` (24 arquivos sem mudança de conteúdo) | a planilha de lançamento em massa, o relatório de validação, o lote com progresso e o rascunho passam a ser do professor |
| `.../lancar-notas/SelecaoContextoNotas.tsx`, `.../lancar-faltas/SelecaoContextoFaltas.tsx` (**novos**, substituem os da academia) | seleção do modelo | o professor escolhe só entre os **seus vínculos** (turma + matéria), o período e a categoria (ou o sumário opcional); o modelo vem com os estudantes da turma |
| `.../lancar-notas/UploadPlanilhaNotas.tsx`, `.../lancar-faltas/UploadPlanilhaFaltas.tsx`, `PageContent.tsx` (x2) | `handleFile`, guarda de acesso | validam contra as turmas e estudantes do professor (`/professor/turmas`, `/professor/turmas/:codigo/estudantes`) e contra o `codigo_academia` do perfil dele; só professor entra; voltam para "Minhas turmas" |
| `.../lancar-notas/notasApi.ts`, `.../lancar-faltas/faltasApi.ts` (**novos**, substituem os antigos) | `registrarNotasBatch`, `registrarFaltasBatch` | enviam o lote para `POST /professor/notas/async` e `POST /professor/faltas/async` |
| `.../lancar-notas/notasParser.test.ts` (**novo**) | — | 3 testes do analisador no caminho do professor |
| `src/app/(painel)/notas/lancar/*` e `src/app/(painel)/faltas/lancar/*` | **apagar as pastas** (depois de copiar) | a academia não tem mais essas páginas |

**Comportamento:** o professor abre a turma, escolhe a aba Notas ou Faltas e usa "Lançar" (matéria, período, categoria ou data, e uma linha por estudante), "Lançar por planilha" (descarrega o modelo da turma, preenche e envia) ou "Corrigir" numa linha (corrigir ou remover, sempre com motivo). Sem vínculo, o servidor responde 403 e a mensagem aparece no formulário. A academia vê as mesmas listas, sem botões de escrita.

## Validação realizada

Num clone de `main` @ `25ddce0` com as mudanças: `npx tsc --noEmit` **sem erros**; `npx vitest run` **104 testes passam** (os do `main` mais 12 desta tarefa: 9 do lançamento do professor e 3 do analisador da planilha); `npx eslint .` **limpo**. `next build` e o teste visual com o backend ligado **não foram corridos**: confira o fluxo (lançar por tabela, lançar por planilha, corrigir, remover) com a Tarefa 153 no ar.

## Falha antiga que não é desta tarefa

Nenhuma nesta validação.

## Como aplicar

1. **Confirme a base:** `git fetch origin && git diff --stat 25ddce0 origin/main -- src`. Vazio = pode substituir.
2. **Apague** a pasta `src/app/(painel)/notas/lancar` e a pasta `src/app/(painel)/faltas/lancar` (os arquivos foram movidos para `src/app/(painel)/professor/lancar-notas` e `.../lancar-faltas`).
3. **Copie** a pasta `rastreio-frontend/` por cima da raiz.
4. **Verifique** (abaixo) e publique **junto** com a Tarefa 153.

## Verificação

```bash
npm install
npx tsc --noEmit
npx vitest run
npx eslint .
```

Esperado: `tsc` sem erros; 104 testes; `eslint` limpo. Descarte qualquer alteração de `yarn.lock`/`package-lock.json`.

## Fora de escopo

- Mostrar a avaliação final recalculada (`motivo_recalculo`, `nota_final_anterior`, selo "Recalculada") nas telas de avaliações: é a **Parte 32** do Plano 2; a API já devolve os campos.

## Marcar como feito

`**Estado:** feito`, `(feito)` no título, secção **Resultado**, mover para `src/docs/Tarefas feitas/`.

## Checklist

- [x] ✅ Professor lança, corrige e remove notas e faltas (subtelas)
- [x] ✅ Academia e secretário só consultam; páginas de lançamento removidas do manifesto
- [x] ✅ Testes novos; `tsc` limpo; lint sem problema novo
