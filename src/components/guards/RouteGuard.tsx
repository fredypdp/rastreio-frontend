// src/components/guards/RouteGuard.tsx
"use client"

import { useEffect, useMemo, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { checkRoutePermission } from '@/lib/route-guards';
import { tokenStorage } from '@/lib/api';
import { useUserCookie } from '@/hooks/useUserCookie';
import { recarregarPerfil } from '@/lib/sessao/perfil-store';
import EsqueletoDaPagina from '@/components/common/EsqueletoDaPagina';

/**
 * Protege a ÁREA DE CONTEÚDO do painel: a barra e o cabeçalho abrem logo; o
 * conteúdo só é montado quando se sabe quem é e se a página é dele.
 */
export default function RouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: loadingUser, erro } = useUserCookie();
  const redirectedRef = useRef<string | null>(null);

  // Calcular permissão baseado no estado atual
  const { allowed, redirectTo } = useMemo(() => {
    const token = tokenStorage.get();
    const isAuthenticated = !!token;
    const userType = user?.tipo || null;

    const deveAlterarSenha = tokenStorage.deveAlterarSenha();
    // O tipo REAL e as permissões entram no guard: o secretário (tipo efetivo `academia`) só abre o
    // que a academia lhe concedeu, e professor e encarregado só a própria área (Parte 14 do Plano 2).
    return checkRoutePermission(pathname, userType, isAuthenticated, deveAlterarSenha, {
      tipoReal: user?.tipo_real ?? user?.tipo ?? null,
      permissoes: user?.permissoes,
    });
  }, [pathname, user]);

  // Resetar flag quando pathname muda
  useEffect(() => {
    redirectedRef.current = null;
  }, [pathname]);

  // Lidar com redirecionamento
  useEffect(() => {
    // Sem perfil (a caminho ou falhou) não há como decidir: não se redireciona.
    if (loadingUser || erro) return;

    if (!allowed && redirectTo && redirectedRef.current !== redirectTo) {
      redirectedRef.current = redirectTo;
      router.push(redirectTo);
    }
  }, [allowed, redirectTo, pathname, router, loadingUser, erro]);

  if (loadingUser) return <EsqueletoDaPagina />;

  if (erro) {
    return (
      <div role="alert" className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">Não foi possível carregar os seus dados</h2>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Verifique a ligação à internet e tente novamente.</p>
        <div className="mt-4 flex justify-center gap-3">
          <button type="button" onClick={() => void recarregarPerfil()} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            Tentar novamente
          </button>
          <button type="button" onClick={() => { tokenStorage.remove(); router.push('/login'); }} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300">
            Sair
          </button>
        </div>
      </div>
    );
  }

  if (!allowed) return <EsqueletoDaPagina aviso="Redirecionando..." />;

  return <>{children}</>;
}
