// src/hooks/useUserCookie.ts
//
// Perfil EFETIVO do usuário. O nome é histórico: o perfil já não vive num cookie
// (ver lib/sessao/perfil-armazenado.ts); vem da loja única da sessão.

import { useEffect, useSyncExternalStore } from 'react';
import { ESTADO_NO_SERVIDOR, assinarPerfil, garantirPerfil, obterEstadoDoPerfil } from '@/lib/sessao/perfil-store';

export function useUserCookie() {
  const { perfil, carregando, erro } = useSyncExternalStore(assinarPerfil, obterEstadoDoPerfil, () => ESTADO_NO_SERVIDOR);

  useEffect(() => {
    garantirPerfil();
  });

  return { user: perfil, loading: carregando, erro };
}
