// src/lib/route-guards.ts
//
// Quem abre cada rota. As regras NÃO vivem mais aqui: `ROUTE_PERMISSIONS` é DERIVADO do manifesto
// único de páginas (`lib/paginas.ts`, Parte 14 do Plano de Atualizações 2). Para criar, mudar ou
// restringir uma página, edite o manifesto; o teste-guarda reprova `page.tsx` sem entrada.

import { UserType } from '@/types/api';
import { isTestesPageEnabled } from '@/lib/app-env';
import { PAGINAS, PAGINAS_DE_CONTA, herdar, paginaDe, normalizarCaminho, secretarioPodeAbrirPagina } from '@/lib/paginas';

export interface RouteConfig {
  path: string;
  allowedTypes: UserType[] | 'public' | 'authenticated';
  redirectIfUnauthorized?: string;
}

export const ROUTE_PERMISSIONS: RouteConfig[] = PAGINAS.map((p) => ({
  path: p.path,
  allowedTypes: p.tipos,
  ...(p.redireciona ? { redirectIfUnauthorized: p.redireciona } : {}),
}));

/** Contexto do perfil REAL, para as regras dos tipos da Parte 4. */
export interface ContextoPerfil {
  /** Tipo real de quem entrou (o `userType` é o efetivo). */
  tipoReal?: UserType | null;
  /** Secretário: permissões concedidas pela academia. */
  permissoes?: string[];
}

function dentroDe(pathname: string, prefixo: string): boolean {
  return pathname === prefixo || pathname.startsWith(`${prefixo}/`);
}

/**
 * Regras do tipo REAL (Parte 4). Devolve o redirecionamento quando a página não
 * é do perfil; undefined se nada a objetar. Só decide o que mostrar — o
 * servidor continua a ser quem permite.
 */
function restricaoDoTipoReal(
  pathname: string,
  userType: UserType | null,
  contexto: ContextoPerfil
): { allowed: false; redirectTo: string } | undefined {
  const real = contexto.tipoReal ?? userType;
  if (real === 'secretario') {
    return secretarioPodeAbrirPagina(pathname, contexto.permissoes) ? undefined : { allowed: false, redirectTo: '/painel' };
  }
  if (real === 'professor') {
    const ok = dentroDe(pathname, '/professor') || PAGINAS_DE_CONTA.some((p) => dentroDe(pathname, p));
    return ok ? undefined : { allowed: false, redirectTo: '/professor' };
  }
  if (real === 'encarregado') {
    if (dentroDe(pathname, '/encarregado') || PAGINAS_DE_CONTA.some((p) => dentroDe(pathname, p))) return undefined;
    // Sem educando escolhido (tipo efetivo ainda 'encarregado') só há a lista de educandos.
    if (userType === 'encarregado') return { allowed: false, redirectTo: '/encarregado' };
    // Com educando: as páginas pessoais do estudante (dados dele) não são do encarregado.
    if (herdar(pathname, 'naoParaTipoReal')?.includes('encarregado')) return { allowed: false, redirectTo: '/perfil' };
    return undefined;
  }
  // Ninguém além do encarregado vê a área do encarregado, nem além do professor a do professor.
  if (dentroDe(pathname, '/encarregado') || dentroDe(pathname, '/professor')) {
    return { allowed: false, redirectTo: '/painel' };
  }
  return undefined;
}

export function checkRoutePermission(
  pathname: string,
  userType: UserType | null,
  isAuthenticated: boolean,
  deveAlterarSenha = false,
  contexto: ContextoPerfil = {}
): {
  allowed: boolean;
  redirectTo?: string;
} {
  const normalizedPath = pathname.endsWith('/') && pathname !== '/'
    ? pathname.slice(0, -1)
    : pathname;

  // SEC-04: com a senha temporária ainda ativa, a única tela permitida é a da
  // troca obrigatória (o servidor recusa o resto com 403 SENHA_TEMPORARIA).
  // O estudante desvinculado (inativo) também troca primeiro.
  if (isAuthenticated && deveAlterarSenha && normalizedPath !== '/trocar-senha') {
    return { allowed: false, redirectTo: '/trocar-senha' };
  }

  if (normalizedPath === '/testes' && !isTestesPageEnabled()) {
    return { allowed: false, redirectTo: '/painel' };
  }

  if (isAuthenticated && userType) {
    const restricao = restricaoDoTipoReal(normalizedPath, userType, contexto);
    if (restricao) return restricao;
  }

  const pagina = paginaDe(normalizedPath);
  const routeConfig = pagina
    ? ({ path: pagina.path, allowedTypes: pagina.tipos, redirectIfUnauthorized: pagina.redireciona } as RouteConfig)
    : undefined;

  if (!routeConfig) {
    if (!isAuthenticated) {
      return { allowed: false, redirectTo: '/' };
    }
    return { allowed: true };
  }

  if (routeConfig.allowedTypes === 'public') {
    if (isAuthenticated && routeConfig.redirectIfUnauthorized) {
      return { allowed: false, redirectTo: routeConfig.redirectIfUnauthorized };
    }
    return { allowed: true };
  }

  if (routeConfig.allowedTypes === 'authenticated') {
    if (!isAuthenticated) {
      return { allowed: false, redirectTo: routeConfig.redirectIfUnauthorized || '/login' };
    }
    return { allowed: true };
  }

  if (Array.isArray(routeConfig.allowedTypes)) {
    if (!isAuthenticated || !userType) {
      return { allowed: false, redirectTo: routeConfig.redirectIfUnauthorized || '/login' };
    }
    if (!routeConfig.allowedTypes.includes(userType)) {
      return { allowed: false, redirectTo: routeConfig.redirectIfUnauthorized || '/' };
    }
    return { allowed: true };
  }

  return { allowed: false, redirectTo: '/login' };
}

export function getRouteInfo(pathname: string): RouteConfig | null {
  const pagina = paginaDe(normalizarCaminho(pathname));
  if (!pagina) return null;
  return {
    path: pagina.path,
    allowedTypes: pagina.tipos,
    ...(pagina.redireciona ? { redirectIfUnauthorized: pagina.redireciona } : {}),
  };
}
