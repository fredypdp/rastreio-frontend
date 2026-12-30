# Tarefa 72 — Telas de saldo de SMS, envio de SMS da academia e cobertura com data (frontend) (feito)

**Estado:** feito
**Repositório:** https://github.com/fredypdp/rastreio-frontend
**Gerado sobre:** `main` @ `8933d50` (inclui a Tarefa 71)
**Entrega:** arquivos completos na pasta `rastreio-frontend/`, com os mesmos caminhos do repositório
**Ordem de deploy:** depois da Tarefa 167 do `rastreio-backend`, na mesma janela

## Contexto

Acompanha a Tarefa 167 do `rastreio-backend` (API 16.0.0).

## O que foi atualizado e onde

| Arquivo | O que mudou |
| --- | --- |
| `src/components/comunicacao/EnvioDeSms.tsx` (**novo**) | SMS da academia: grupo ou pessoas, filtros, citação, prévia e confirmação |
| `src/components/comunicacao/EnvioDeSms.test.tsx` (**novo**) | só envia depois da prévia; repetir usa o mesmo `envio_id` |
| `src/app/(painel)/comunicacao/PageContent.tsx` | mostra o envio com o módulo ativo; só GoSMS |
| `src/components/comunicacao/CotaDoSpuri.tsx` | saldo no provedor, reservado, disponível e carregamentos |
| `src/components/comunicacao/CotaSms.tsx` | tabela de movimentos reutilizável |
| `src/components/paineis/LinhasDeCobranca.tsx` | coluna do intervalo que cada linha cobre |
| `src/components/paineis/ExcedenteCompraPainel.tsx` | o excedente vale nas renovações já pagas |
| `src/components/paineis/assinatura/AssinaturaHistoricoPainel.tsx` | acréscimos que começam mais tarde |
| `src/app/(painel)/estudantes/credenciais/PageContent.tsx` | pendentes também por SMS não enviado |
| `src/lib/api/modulos-service.ts` | `envioSmsService`; saldo do Spuri; pacotes manuais retirados |
| `src/types/modulos.ts` | tipos do envio, do saldo e dos intervalos |

## Validação realizada

- `npx tsc --noEmit` e `npx eslint src` limpos; `npx vitest run`: 41 arquivos, 196 testes a passar.
- `npm run build`: compila. Só na cópia de validação troquei a fonte do Google (o ambiente não a descarrega); o `layout.tsx` entregue não mudou.
- As telas novas não foram experimentadas num navegador contra o backend.

## Resultado

Feito.
