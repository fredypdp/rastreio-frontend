// src/lib/modulos/demonstracao.ts
//
// Tarefa 53 — números da demonstração gratuita que os textos do painel citam. Vêm do back-end
// (catálogo de módulos): se mudarem lá, mude aqui.

import { ApiError } from '@/lib/api/client';
import type { AssinaturaResponse } from '@/types/modulos';

/** Dias corridos da demonstração (back: DiasDemonstracao). */
export const DIAS_DA_DEMONSTRACAO = 15;

/** Estudantes ativos permitidos na demonstração (back: LimiteEstudantesDemonstracao, Tarefa 148). */
export const LIMITE_ESTUDANTES_DEMONSTRACAO = 500;

// Parte 30 do Plano 2 (back-end, Tarefa 152): a demonstração é só para quem ainda não paga.


/** `code` do 409 de POST /academia/modulos/demonstracao quando há plano ou módulo pago em curso. */
export const CODIGO_DEMONSTRACAO_COM_PLANO_PAGO = 'demonstracao_indisponivel_com_plano_pago';

/** O erro é a recusa da demonstração por haver plano ou módulo pago em curso? */
export function ehDemonstracaoIndisponivelComPlanoPago(err: unknown): boolean {
  return err instanceof ApiError && err.status === 409 && err.data?.code === CODIGO_DEMONSTRACAO_COM_PLANO_PAGO;
}

/**
 * O aviso "a demonstração já foi usada" só vale para quem de fato a usou. Quem apenas paga NÃO o vê
 * (a demonstração está indisponível por outro motivo). Com servidor anterior à 7.6.0 (sem
 * `motivo_indisponivel`) vale a regra antiga: usada e não em curso.
 */
export function mostrarAvisoDemonstracaoJaUsada(d: AssinaturaResponse['data']['demonstracao']): boolean {
  if (d.disponivel || d.em_curso) return false;
  if (d.motivo_indisponivel !== undefined) return d.motivo_indisponivel === 'ja_usada';
  return d.usada;
}
