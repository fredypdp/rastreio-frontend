// src/components/contas/AvisoCredenciaisConta.tsx
import React from 'react';
import type { CredenciaisEnvio } from '@/types/api';

/**
 * Resultado do envio das credenciais de uma conta NOVA de secretário, professor ou encarregado. A senha
 * nunca aparece na tela: segue para o contato da própria pessoa (SMS; e-mail na demonstração gratuita).
 * Se o envio falhar, a conta continua criada e ativa: o caminho é "Reenviar credenciais" (Parte 28,
 * Tarefa 55), nunca excluir e criar de novo.
 */
export default function AvisoCredenciaisConta({ credenciais, quem }: { credenciais?: CredenciaisEnvio; quem: string }) {
  if (!credenciais) return null;
  const porEmail = credenciais.canal === 'email';
  if (credenciais.enviada || credenciais.motivo === 'em_fila') {
    return (
      <p className="text-sm text-green-700 dark:text-green-400">
        As credenciais temporárias de {quem} foram enviadas por {porEmail ? 'e-mail' : 'SMS'}. A senha deve ser trocada no primeiro acesso.
      </p>
    );
  }
  const porque =
    credenciais.motivo === 'ambiente_nao_producao'
      ? `Este ambiente não é de produção: ${porEmail ? 'o e-mail' : 'o SMS'} não foi enviado.`
      : credenciais.motivo === 'provedor_nao_configurado'
        ? 'Nenhum provedor de SMS padrão está configurado.'
        : credenciais.motivo === 'canal_email_indisponivel'
          ? 'O envio de e-mail não está configurado.'
          : `Não foi possível enviar ${porEmail ? 'o e-mail' : 'o SMS'}.`;
  return (
    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
      {porque} A conta foi criada e continua ativa, mas {quem} ainda não recebeu as credenciais. Quando o envio estiver resolvido, use
      “Reenviar credenciais” na lista abaixo: não é preciso excluir a conta nem criá-la de novo.
    </p>
  );
}
