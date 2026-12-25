# (feito) Tarefa 64 — Plano 2, Fase 3: só o encarregado altera o documento e fim da fila de conflitos (frontend)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `6f70293`
**Ordem de deploy:** junto com a Tarefa 159 do `rastreio-backend`.

## O que mudou

- `components/encarregados/DetalheEncarregado.tsx`: a academia deixa de ter o formulário de troca; fica o aviso de que só o encarregado altera o documento.
- `components/encarregados/ListaEncarregados.tsx` e `lib/api/encarregados-service.ts`: saem o filtro de conflitos, a lista sem encarregado e a rota de troca pela academia.
- O encarregado continua a atualizar o documento em "Meus educandos".
- `CLAUDE.md` (regra 31).

## Validação

`tsc` e `eslint` sem problemas, 171 testes, `next build` (com a fonte do Google retirada só durante o build). A parte visual não foi vista num navegador.
