// src/lib/api/modulos-normalizar.ts
//
// Plano de Atualizações, Parte 29-3 — o back-end é em Go e um slice sem
// elementos e sem inicialização vira `null` no JSON. Os painéis de assinatura
// fazem `.length`, `.map` e `.filter` nessas listas e quebravam com
// "Cannot read properties of null (reading 'length')". A rede de segurança fica
// aqui, num único ponto: toda lista que o front trata como lista chega como
// lista, mesmo que o servidor mande `null` ou omita o campo.
//
// Funções puras e sem dependência de React, para poderem ser verificadas fora
// do navegador.

import type {
  AssinaturaResponse,
  CotacaoExcedenteResponse,
  DemonstracaoResponse,
  MetodosPagamentoModulosResponse,
  ModuloCatalogo,
  PedidosResponse,
} from '@/types/modulos';

/** Devolve a lista, ou uma lista vazia quando o servidor mandou `null` ou nada. */
export const lista = <T>(valor: readonly T[] | null | undefined): T[] => (Array.isArray(valor) ? [...valor] : []);

function normalizarModulo(m: ModuloCatalogo): ModuloCatalogo {
  // `pacotes` é opcional (só a Comunicação tem): continua ausente quando não vier.
  const { pacotes, ...resto } = m;
  return {
    ...resto,
    planos: lista(m.planos),
    precos: lista(m.precos),
    ...(pacotes == null ? {} : { pacotes: lista(pacotes) }),
  };
}

/** GET /academia/modulos e GET /admin/academias/:codigo/modulos. */
export function normalizarAssinatura(r: AssinaturaResponse): AssinaturaResponse {
  const d = r.data;
  return {
    ...r,
    data: {
      ...d,
      estados: lista(d.estados),
      periodos: lista(d.periodos),
      ...(d.modulos == null ? {} : { modulos: lista(d.modulos).map(normalizarModulo) }),
    },
  };
}

/** POST /academia/modulos/demonstracao. */
export function normalizarDemonstracao(r: DemonstracaoResponse): DemonstracaoResponse {
  return { ...r, data: { ...r.data, periodos: lista(r.data?.periodos) } };
}

/** GET /academia/modulos/pagamento. */
export function normalizarMetodos(r: MetodosPagamentoModulosResponse): MetodosPagamentoModulosResponse {
  return { ...r, data: { ...r.data, metodos: lista(r.data?.metodos) } };
}

/** GET /academia/modulos/excedente/cotacao. */
export function normalizarCotacaoExcedente(r: CotacaoExcedenteResponse): CotacaoExcedenteResponse {
  return { ...r, data: { ...r.data, linhas: lista(r.data?.linhas) } };
}

/** GET /academia/modulos/pedidos. */
export function normalizarPedidos(r: PedidosResponse): PedidosResponse {
  return { ...r, data: lista(r.data) };
}
