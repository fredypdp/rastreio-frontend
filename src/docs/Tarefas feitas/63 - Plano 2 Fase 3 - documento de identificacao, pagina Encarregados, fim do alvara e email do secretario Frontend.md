# (feito) Tarefa 63 — Plano 2, Fase 3: documento de identificação, página Encarregados, fim do alvará e e-mail do secretário (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `62e4c16`
**Ordem de deploy:** depende da **Tarefa 158 do `rastreio-backend`**; publicar os dois juntos (mudança incompatível no cadastro).

---

## Contexto

Front-end das Partes 9, 15, 27 e 31 do Plano de Atualizações 2.

## O que foi atualizado e onde

| Arquivo (em `src/`) | O que mudou |
| --- | --- |
| `lib/documento-identificacao.ts`, `lib/api/encarregados-service.ts`, `hooks/useAceitaPassaporte.ts`, `components/documentos/` (**novos**) | Regra do documento, rotas da seção 34 da API, seletor BI/passaporte e formulário de troca |
| `components/encarregados/`, `app/(painel)/estudantes/encarregados/` (**novos**), `lib/paginas.ts` | Página **Encarregados** (lista e perfil) em Estudantes, com `encarregados.ver` |
| `app/(painel)/encarregado/` | O encarregado vê e atualiza o próprio documento |
| `estudantes/cadastrar/` (individual e massa), `components/estudantes/` | BI ou passaporte; documento do encarregado no bloco dele; planilha ganha as colunas O e P (modelos antigos continuam a funcionar) |
| `estudantes/PageContent.tsx`, `configuracoes/personalizar/`, `solicitacoes/`, `testes/` | Exibição e edição pelo novo modelo |
| `configuracoes/PassaporteSettingsCard.tsx` (**novo**) | A academia liga ou desliga o passaporte |
| `secretarios/PageContent.tsx` | E-mail obrigatório |
| Cadastro e detalhe de academia, solicitações de cadastro, `lib/api/` | Fim do alvará |
| `lib/api/client.ts` | `api.putForm` |
| `lib/permissoes-contrato.json` | Cópia do contrato do back-end |

**Apagados:** `app/(painel)/configuracoes/AlvaraSettingsCard.tsx` e, por não serem importados por ninguém e usarem campos removidos, `app/(painel)/configuracoes/EstudanteSection.tsx` e `components/user-profile/ProfileEditCard.tsx`.

## Validação realizada

- Base de `main`: `tsc` e `eslint` sem problemas, 162 testes.
- Depois: `npx tsc --noEmit` e `npx eslint .` sem problemas, **171 testes**, varredura da regra 12 sem resultado.
- `next build` passa trocando temporariamente a fonte do Google (o ambiente não alcança `fonts.googleapis.com`); o arquivo foi restaurado.
- **A parte visual não foi vista num navegador.**

## Verificação

1. Cadastrar um estudante escolar com passaporte do encarregado; cadastrar o irmão pelo mesmo telefone: o documento não é pedido de novo.
2. Estudantes → Encarregados: abrir o perfil, ver o PDF, trocar o documento.
3. Personalizar (academia): desligar o passaporte e tentar um cadastro novo com ele.

## Fora de escopo

Partes 44 e 45.
