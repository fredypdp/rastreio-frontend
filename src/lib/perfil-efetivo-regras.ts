// src/lib/perfil-efetivo-regras.ts
//
// Regras PURAS (sem rede) de quais páginas o secretário pode abrir. Desde a Parte 14 do Plano de
// Atualizações 2 elas são DERIVADAS do manifesto único de páginas (`lib/paginas.ts`): a permissão,
// a reserva à conta da academia e a negação ao secretário de cada página moram lá. Este arquivo
// continua separado para o guard de rotas importá-las sem arrastar o cliente HTTP.

import { permissaoDaPaginaManifesto, rotaInicialDoManifesto, secretarioPodeAbrirPagina } from '@/lib/paginas';

/** Permissão exigida da página (ou null se qualquer secretário a vê). */
export const permissaoDaPagina = permissaoDaPaginaManifesto;

/** O secretário (com estas permissões) pode abrir a página? */
export const secretarioPodeAbrir = secretarioPodeAbrirPagina;

/** Rota inicial de cada tipo real depois do login. */
export const rotaInicial = rotaInicialDoManifesto;
