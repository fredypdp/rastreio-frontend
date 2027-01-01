// src/components/common/CredenciaisEnvioAviso.tsx
import type { CredenciaisEnvio } from '@/types/api';

/**
 * Texto do resultado do envio das credenciais (SEC-04 e Parte 48).
 *
 * As credenciais NUNCA aparecem no ecrã. Por SMS segue uma senha temporária, de
 * troca obrigatória; por e-mail segue só um link para definir a senha. Falha de
 * envio não desfaz o cadastro; a conta fica elegível a "Reenviar credenciais".
 */
export function descreverEnvioCredenciais(credenciais: CredenciaisEnvio | undefined, destino: string): { tipo: 'ok' | 'aviso'; texto: string } | null {
  if (!credenciais) return null;
  const canal = credenciais.canal === 'email' ? 'e-mail' : 'SMS';
  if (credenciais.enviada) {
    if (credenciais.canal === 'email') {
      return { tipo: 'ok', texto: `Foi enviado por e-mail ${destino} um link para definir a senha. Vale por 72 horas.` };
    }
    return { tipo: 'ok', texto: `As credenciais temporárias foram enviadas por ${canal} ${destino}. Deverão ser trocadas no primeiro acesso.` };
  }
  // Ao utilizador só se diz o que ele pode fazer: nunca a causa interna da falha.
  switch (credenciais.motivo) {
    case 'em_fila':
      return { tipo: 'ok', texto: `As credenciais temporárias estão na fila de envio por ${canal} ${destino}.` };
    default:
      return { tipo: 'aviso', texto: `Não foi possível enviar as credenciais por ${canal}. A conta foi criada: use "Reenviar credenciais" para tentar de novo.` };
  }
}

export default function CredenciaisEnvioAviso({ credenciais, destino }: { credenciais?: CredenciaisEnvio; destino: string }) {
  const info = descreverEnvioCredenciais(credenciais, destino);
  if (!info) return null;
  const classes = info.tipo === 'ok'
    ? 'text-green-700 dark:text-green-400'
    : 'rounded-lg bg-amber-50 p-3 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300';
  return <p className={`text-xs ${classes}`}>{info.texto}</p>;
}
