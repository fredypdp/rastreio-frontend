# (feito) Tarefa 67 — Secretários, Encarregados e nada de detalhe interno na tela (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` com as Tarefas 65 e 66
**Ordem de deploy:** junto com a Tarefa 162 do `rastreio-backend`.

## O que mudou

- Avisos de credenciais deixam de traduzir causas internas; falha de rede deixa de mostrar "Failed to fetch".
- Secretários e professores: excluir e reenviar confirmam em **subtela** (`useConfirmacao({ subtela: true })`).
- Tema escuro: o `body` passa a ter cor de texto; `color-scheme: dark` nos controlos nativos.
- Encarregados: turma e ano, agrupamento e filtro por instituição, reenvio na lista e no perfil.
- Cadastro de estudante: o encarregado também é achado pelo BI ou passaporte.
- Secretário: dica do campo de e-mail.

## Validação

`tsc`, `eslint` e 175 testes. Vistas num navegador, no tema escuro: Secretários (lista, confirmação e falha de reenvio), Encarregados (academia e administrador) e o login sem servidor. Professores e o cadastro de estudante não foram vistos no navegador.
