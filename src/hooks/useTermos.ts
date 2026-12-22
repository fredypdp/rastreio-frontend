'use client';

import { useMemo } from 'react';
import { useUserType } from '@/hooks/useRoutePermission';
import { aplicarTermos, nivelDoPerfil, termosDisciplina, type TermosDisciplina } from '@/lib/termos';

/**
 * Termos do glossário (Parte 12) pelo nível da academia do usuário logado:
 * "Disciplina" (escola), "Cadeira" (superior) ou "Disciplina/Cadeira" (sem
 * academia no contexto, como o administrador).
 */
export function useTermos(): TermosDisciplina {
  const { user } = useUserType();
  const nivel = nivelDoPerfil(user);
  return useMemo(() => termosDisciplina(nivel), [nivel]);
}

/**
 * Função que aplica o glossário a um texto que não é escrito na tela (rótulo
 * vindo de uma lista, mensagem de fora): "matéria" → "disciplina" ou "cadeira"
 * pelo nível da academia do usuário.
 */
export function useAplicarTermos(): (texto: string) => string {
  const { user } = useUserType();
  const nivel = nivelDoPerfil(user);
  return useMemo(() => (texto: string) => aplicarTermos(texto, nivel), [nivel]);
}
