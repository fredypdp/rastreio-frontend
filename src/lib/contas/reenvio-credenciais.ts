// src/lib/contas/reenvio-credenciais.ts
//
// Plano 1, Parte 28 (Tarefa 55 no front-end; back-end Tarefa 152) — reenvio de credenciais de
// secretário, professor e encarregado. Funções puras: o canal previsto, os textos da confirmação e
// do resultado e a leitura dos erros do servidor.
//
// Regras do servidor que as telas refletem (Documentação da API, "POST /secretarios|professores|
// encarregados/:id/credenciais/reenviar"):
//  - secretário: por E-MAIL (link para definir a senha) se a conta tem e-mail; senão, SMS (senha temporária);
//  - professor: SMS ao telefone dele; na demonstração gratuita, e-mail;
//  - encarregado: SMS ao telefone dele (o servidor barra na demonstração);
//  - a falha do envio NUNCA apaga nem desativa a conta: a senha já foi trocada e o reenvio continua
//    disponível (o estado é `deve_alterar_senha`, o mesmo "credenciais pendentes" do estudante).

import { ApiError, formatApiError } from '@/lib/api/client';
import { AVISO_CREDENCIAIS_NA_DEMONSTRACAO, ehRecursoIndisponivel } from '@/lib/modulos/recursos';
import type { CredenciaisEnvio, ReenviarCredenciaisResponse } from '@/types/api';

export type TipoContaReenvio = 'secretario' | 'professor' | 'encarregado';
export type CanalCredenciais = 'sms' | 'email';

/** `code` do 403 quando o encarregado está fora do alcance da academia (tem educando noutra instituição). */
export const CODIGO_REENVIO_INDISPONIVEL = 'reenvio_indisponivel';

/** Canal que o servidor vai usar, para a confirmação dizer a verdade antes de redefinir a senha. */
export function canalPrevisto(tipo: TipoContaReenvio, conta: { email?: string | null }, emDemonstracao: boolean): CanalCredenciais {
  if (tipo === 'secretario') return conta.email && conta.email.trim() ? 'email' : 'sms';
  if (tipo === 'professor') return emDemonstracao ? 'email' : 'sms';
  return 'sms';
}

const NOME_DO_CANAL: Record<CanalCredenciais, string> = { sms: 'SMS', email: 'e-mail' };

export function textoConfirmacaoReenvio(nome: string, canal: CanalCredenciais): string {
  // Por e-mail nunca vai senha (Parte 48): vai um link para a pessoa definir a sua.
  if (canal === 'email') {
    return `Enviar por e-mail a ${nome} um novo link para definir a senha? A senha atual e as sessões abertas dessa conta deixam de valer.`;
  }
  return `Gerar uma nova senha temporária para ${nome} e enviá-la por SMS? A senha atual e as sessões abertas dessa conta deixam de valer.`;
}

// Só motivos que a pessoa pode resolver. Causas internas do sistema nunca vão para a tela.
const PORQUE: Partial<Record<NonNullable<CredenciaisEnvio['motivo']>, string>> = {
  telefone_invalido: 'o telefone cadastrado não é válido',
};

export interface FeedbackReenvio {
  tipo: 'ok' | 'erro';
  texto: string;
}

/**
 * Resultado de um reenvio que o servidor aceitou (200). `enviada = false` NÃO é erro de rede: a senha
 * foi redefinida e a conta continua ativa; só o envio falhou, e o reenvio segue disponível.
 */
export function feedbackDoReenvio(res: ReenviarCredenciaisResponse | undefined, nome: string): FeedbackReenvio {
  const envio = res?.credenciais;
  const canal: CanalCredenciais = envio?.canal === 'email' ? 'email' : 'sms';
  if (envio?.enviada) {
    return { tipo: 'ok', texto: `Credenciais de ${nome} reenviadas por ${NOME_DO_CANAL[canal]}.` };
  }
  const porque = envio?.motivo ? PORQUE[envio.motivo] : undefined;
  return {
    tipo: 'erro',
    texto: `A senha de ${nome} foi redefinida, mas o envio por ${NOME_DO_CANAL[canal]} não foi feito${porque ? ` (${porque})` : ''}. A conta continua ativa: tente reenviar mais tarde.`,
  };
}

/** Texto do erro de um reenvio recusado pelo servidor (403, 404, 409, 422, 429...). */
export function textoErroDoReenvio(err: unknown): string {
  if (ehRecursoIndisponivel(err)) return AVISO_CREDENCIAIS_NA_DEMONSTRACAO;
  // 429 (intervalo de 10 min), 403 reenvio_indisponivel, 409 conta_inativa, 422 sem canal: o servidor já
  // diz o que fazer; a mensagem dele é a certa.
  return formatApiError(err, 'Não foi possível reenviar as credenciais.');
}

/** O 403 é "encarregado fora do alcance desta academia"? */
export function ehReenvioIndisponivel(err: unknown): boolean {
  return err instanceof ApiError && err.status === 403 && err.data?.code === CODIGO_REENVIO_INDISPONIVEL;
}
