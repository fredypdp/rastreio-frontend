/**
 * Regra única de valor monetário no frontend (Parte 8, Garantia 4). Espelha o
 * validador único do backend (`utils.ValidarValorMonetario`): número finito,
 * maior que zero, no máximo 2 casas decimais e no máximo o teto do
 * NUMERIC(14,2). Valor inválido é RECUSADO, nunca arredondado.
 */

/** Maior valor que cabe em NUMERIC(14,2) (o mesmo do backend). */
export const MAX_VALOR_KZ = 999999999999.99;

/** 999999999999.99 em centavos tem 14 dígitos: é o máximo que a máscara aceita. */
export const MAX_DIGITOS_VALOR_KZ = 14;

export interface OpcoesLerValor {
  /** Quando true (serviços), a mensagem de "zero" explica o modo Gratuito. */
  gratuito?: boolean;
}

/**
 * Lê um valor em Kz digitado ("15", "15,50", "15.5", "45000.00") e devolve o
 * número ou a mensagem de erro. Recusa — nunca arredonda — mais de 2 casas
 * decimais, zero, negativo e valor acima do teto do banco.
 */
export function lerValor(
  texto: string,
  campo: string,
  opcoes: OpcoesLerValor = { gratuito: true },
): { valor: number; erro?: undefined } | { valor?: undefined; erro: string } {
  const t = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return { erro: `${campo}: informe um valor válido.` };
  if ((t.split(".")[1] ?? "").length > 2) return { erro: `${campo}: use no máximo 2 casas decimais.` };
  const v = Number(t);
  if (!Number.isFinite(v) || !(v > 0)) {
    return { erro: `${campo}: o valor deve ser maior que zero${opcoes.gratuito ? " (para não cobrar, marque Gratuito)" : ""}.` };
  }
  if (v > MAX_VALOR_KZ) return { erro: `${campo}: valor acima do máximo permitido.` };
  return { valor: v };
}
