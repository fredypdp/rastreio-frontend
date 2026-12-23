// src/lib/modulos/rotas.ts
//
// Regras PURAS (sem rede) que ligam uma página do painel ao módulo que a
// governa. Desde a Parte 14 do Plano 2 o módulo de cada página vem do manifesto único
// (`lib/paginas.ts`). Espelha, no nível das páginas, internal/modulos/rotas.go do backend
// (Parte 9). Quem decide é sempre o servidor: isto só serve para o front
// mostrar o aviso certo e a página de assinatura do módulo certo.

import type { ModuloId, RecursoModulo } from '@/types/modulos';
import { moduloDaPagina } from '@/lib/paginas';

/** Página da assinatura (Minha assinatura / Módulos), reservada à academia. */
export const ROTA_ASSINATURA = '/assinatura';

/** Página de assinatura de um módulo (planos, preços e, na Parte 10, a contratação). */
export const rotaAssinaturaDoModulo = (modulo: ModuloId): string => `${ROTA_ASSINATURA}/${modulo}`;

/**
 * Página → recurso que um plano (a demonstração) pode excluir. Vazio desde a Tarefa 52: o cadastro de
 * estudantes funciona na demonstração; o que ela exclui é o ENVIO de credenciais, e a página
 * /estudantes/credenciais mostra isso sozinha (abre com ou sem o módulo pago).
 */
const RECURSO_DA_PAGINA: ReadonlyArray<readonly [string, RecursoModulo]> = [];

const dentroDe = (pathname: string, prefixo: string) => pathname === prefixo || pathname.startsWith(`${prefixo}/`);

/** Módulo da página, ou null quando a página não pertence a nenhum módulo (conta, perfil, assinatura, admin). */
export function moduloDaRota(pathname: string): ModuloId | null {
  return moduloDaPagina(pathname);
}

/** Recurso da página, ou null. */
export function recursoDaRota(pathname: string): RecursoModulo | null {
  const achou = RECURSO_DA_PAGINA.find(([prefixo]) => dentroDe(pathname, prefixo));
  return achou ? achou[1] : null;
}

export const NOME_DO_MODULO: Record<ModuloId, string> = {
  gestao_academica: 'Gestão Acadêmica',
  financas: 'Finanças',
  facturacao: 'Facturação',
  comunicacao: 'Comunicação',
  servicos: 'Serviços',
};

export const NOME_DO_RECURSO: Record<RecursoModulo, string> = {
  envio_credenciais_estudantes: 'O envio de credenciais de estudantes e encarregados',
};

/** Texto genérico que o servidor devolve (regra 10): é o que quem não contrata vê. */
export const MENSAGEM_SERVICO_INDISPONIVEL = 'Serviço indisponível no momento';
