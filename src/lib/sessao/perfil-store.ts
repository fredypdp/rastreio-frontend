// src/lib/sessao/perfil-store.ts
//
// Fonte única do perfil EFETIVO no navegador (ver lib/perfil-efetivo.ts).
//
// Regras que impedem pedidos em ciclo a /meu-perfil:
//  - há no máximo UM pedido automático por sessão em cada carregamento da página,
//    com sucesso ou com erro; repetir é só por ação da pessoa (recarregarPerfil);
//  - ninguém recarrega a página para os componentes verem o perfil: eles são
//    avisados pela própria loja;
//  - um perfil igual ao atual mantém o mesmo objeto, para não disparar efeitos.

import { carregarPerfilEfetivo } from '@/lib/perfil-efetivo';
import { tokenStorage } from '@/lib/api/client';
import { educandoStorage } from '@/lib/utils/educando';
import { removeCookie } from '@/lib/utils/cookies';
import type { MeuPerfilResponse } from '@/types/api';
import { apagarPerfilArmazenado, gravarPerfilArmazenado, lerPerfilArmazenado, marcaDaSessao } from './perfil-armazenado';

export interface EstadoPerfil {
  perfil: MeuPerfilResponse | null;
  /** Ainda não se sabe quem é: nada que dependa do tipo ou das permissões é mostrado. */
  carregando: boolean;
  /** O pedido falhou e não há cópia local. */
  erro: boolean;
}

export const ESTADO_NO_SERVIDOR: EstadoPerfil = { perfil: null, carregando: true, erro: false };
const SEM_SESSAO: EstadoPerfil = { perfil: null, carregando: false, erro: false };

let estado: EstadoPerfil = SEM_SESSAO;
let marca: string | null = null;
let pedidoFeito: string | null = null;
let pedidoFeitoEm = 0;
let ultimoPedido = 0;
let emCurso: Promise<void> | null = null;
let cookieAntigoApagado = false;
const ouvintes = new Set<() => void>();
/** Ao voltar ao perfil, uma cópia mais nova que isto dispensa outro pedido. */
const FRESCO_MS = 30_000;

const avisar = () => ouvintes.forEach((o) => o());

/** Alinha a loja com a sessão atual (login, logout ou troca de educando). Não avisa ninguém. */
function sincronizar(): void {
  if (typeof window === 'undefined') return;
  if (!cookieAntigoApagado) {
    // Versões anteriores guardavam o perfil num cookie, que ia em todos os pedidos.
    removeCookie('user');
    cookieAntigoApagado = true;
  }
  const token = tokenStorage.get();
  const atual = token ? marcaDaSessao(token, educandoStorage.get()) : null;
  if (atual === marca) return;
  marca = atual;
  pedidoFeito = null;
  if (!atual) {
    estado = SEM_SESSAO;
    return;
  }
  const guardado = lerPerfilArmazenado(atual);
  estado = guardado ? { perfil: guardado, carregando: false, erro: false } : { perfil: null, carregando: true, erro: false };
}

export function assinarPerfil(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function obterEstadoDoPerfil(): EstadoPerfil {
  sincronizar();
  return estado;
}

/** Leitura direta, para quem precisa do perfil fora de um hook. */
export function lerPerfil(): MeuPerfilResponse | null {
  return obterEstadoDoPerfil().perfil;
}

/** Guarda um perfil EFETIVO recém-obtido. */
export function definirPerfil(perfil: MeuPerfilResponse): void {
  sincronizar();
  if (!marca) return;
  gravarPerfilArmazenado(marca, perfil);
  if (estado.perfil && !estado.erro && JSON.stringify(estado.perfil) === JSON.stringify(perfil)) return;
  estado = { perfil, carregando: false, erro: false };
  avisar();
}

function buscar(): Promise<void> {
  const token = tokenStorage.get();
  if (!token || !marca) return Promise.resolve();
  pedidoFeito = marca;
  pedidoFeitoEm = Date.now();
  const numero = ++ultimoPedido;
  // A resposta só vale se a sessão for a mesma e nenhum pedido mais novo tiver saído. Compara-se o
  // token, não a marca: o próprio carregamento pode largar um educando sem vínculo.
  const vale = () => numero === ultimoPedido && tokenStorage.get() === token;

  const promessa = carregarPerfilEfetivo(token)
    .then((perfil) => {
      if (!vale() || !perfil?.tipo) return;
      sincronizar();
      pedidoFeito = marca;
      definirPerfil(perfil);
    })
    .catch(() => {
      if (!vale() || estado.perfil) return; // com cópia local, o servidor continua a decidir
      estado = { perfil: null, carregando: false, erro: true };
      avisar();
    })
    .finally(() => {
      if (numero === ultimoPedido) emCurso = null;
    });
  emCurso = promessa;
  return promessa;
}

/** Chamado por quem usa o perfil: pede-o uma única vez por sessão e carregamento. */
export function garantirPerfil(): void {
  sincronizar();
  if (marca && pedidoFeito !== marca) void buscar();
}

/** Pede o perfil outra vez, depois de o alterar ou em "Tentar novamente". */
export function recarregarPerfil(): Promise<void> {
  sincronizar();
  if (!marca) return Promise.resolve();
  if (estado.erro) {
    estado = { perfil: null, carregando: true, erro: false };
    avisar();
  }
  return buscar();
}

/** Ao abrir a tela do perfil: atualiza a cópia se ela já não for recente. */
export function revalidarPerfil(): Promise<void> {
  sincronizar();
  if (marca && pedidoFeito === marca && Date.now() - pedidoFeitoEm < FRESCO_MS) return emCurso ?? Promise.resolve();
  return recarregarPerfil();
}

/** Apaga o perfil (logout ou troca de educando). */
export function esquecerPerfil(): void {
  apagarPerfilArmazenado();
  marca = null;
  pedidoFeito = null;
  ultimoPedido++;
  emCurso = null;
  estado = SEM_SESSAO;
  avisar();
}
