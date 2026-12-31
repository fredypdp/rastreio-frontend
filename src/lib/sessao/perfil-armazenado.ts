// src/lib/sessao/perfil-armazenado.ts
//
// Cópia local do perfil da sessão. NÃO vai num cookie: o navegador descarta em
// silêncio um cookie acima de 4096 bytes, e o perfil de um secretário com muitas
// permissões passa disso (foi a causa do ciclo de recarregamentos). Também não
// precisa de ir para o servidor do front-end em cada pedido.
//
// A cópia fica presa à sessão que a criou (token e educando): outro login, outra
// conta ou outro educando nunca a lê. É só para a página abrir já; quem permite
// ou nega é sempre o servidor, e o perfil é revalidado em cada carregamento.

import type { MeuPerfilResponse } from '@/types/api';

const CHAVE = 'spuri.perfil';

/** Identifica a sessão sem repetir o token no armazenamento (FNV-1a, não é segurança). */
export function marcaDaSessao(token: string, educando?: string | null): string {
  let h = 0x811c9dc5;
  const texto = `${token}|${educando ?? ''}`;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

export function lerPerfilArmazenado(marca: string): MeuPerfilResponse | null {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const { dono, perfil } = JSON.parse(bruto) as { dono?: string; perfil?: MeuPerfilResponse };
    return dono === marca && perfil?.tipo ? perfil : null;
  } catch {
    return null;
  }
}

/** Sem armazenamento (cheio, bloqueado) a sessão continua só em memória. */
export function gravarPerfilArmazenado(marca: string, perfil: MeuPerfilResponse): void {
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify({ dono: marca, perfil }));
  } catch {
    // nada a fazer: a cópia é só uma conveniência
  }
}

export function apagarPerfilArmazenado(): void {
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    // idem
  }
}
