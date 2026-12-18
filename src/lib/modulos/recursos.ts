// src/lib/modulos/recursos.ts
//
// Parte 29 do Plano 2 — o servidor responde 403 `recurso_indisponivel` quando o plano ativo (a
// demonstração) exclui o recurso da rota. Em vez da mensagem genérica, as telas mostram um aviso
// próprio que aponta para onde o recurso é tratado.

import { ApiError } from '@/lib/api/client';

export const CODIGO_RECURSO_INDISPONIVEL = 'recurso_indisponivel';

/** O erro é a recusa do servidor por recurso excluído do plano? */
export function ehRecursoIndisponivel(err: unknown): boolean {
  return err instanceof ApiError && err.status === 403 && err.data?.code === CODIGO_RECURSO_INDISPONIVEL;
}

export const AVISO_CREDENCIAIS_NA_DEMONSTRACAO =
  'O envio de credenciais não está disponível na demonstração gratuita. Veja as credenciais pendentes em Estudantes > Credenciais e envie-as depois de contratar um plano.';
