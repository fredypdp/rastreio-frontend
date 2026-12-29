// src/lib/provedores.ts
//
// Plano 2, Parte 36 — a ÚNICA definição da ordem dos provedores de pagamento nas
// listas: Intelize, AppyPay, PayPay. A Intelize ainda não vem no catálogo do
// servidor (a integração é a Parte 37): entra na lista como "em preparação".

import type { FinanceiroProvedor } from '@/types/api';

export const PROVEDOR_INTELIZE = 'INTELIZE';

export const ORDEM_DOS_PROVEDORES = [PROVEDOR_INTELIZE, 'APPYPAY', 'PAYPAY'];

const INTELIZE_EM_PREPARACAO: FinanceiroProvedor = {
  id: PROVEDOR_INTELIZE,
  nome: 'Intelize',
  slug: 'intelize',
  metodos: [],
  campos_credenciais: [],
  usa_segredo_webhook: false,
};

const posicao = (id: string) => {
  const i = ORDEM_DOS_PROVEDORES.indexOf(id);
  return i < 0 ? ORDEM_DOS_PROVEDORES.length : i;
};

/** Catálogo do servidor na ordem definida, com a Intelize em preparação se ele ainda não a trouxer. */
export function listaDeProvedores(catalogo: FinanceiroProvedor[]): FinanceiroProvedor[] {
  const lista = catalogo.some((p) => p.id === PROVEDOR_INTELIZE) ? [...catalogo] : [INTELIZE_EM_PREPARACAO, ...catalogo];
  return lista.sort((a, b) => posicao(a.id) - posicao(b.id));
}

/** true enquanto o provedor aparece só com o passo a passo (sem credenciais nem ativação). */
export function emPreparacao(id: string, catalogo: FinanceiroProvedor[]): boolean {
  return id === PROVEDOR_INTELIZE && !catalogo.some((p) => p.id === PROVEDOR_INTELIZE);
}
