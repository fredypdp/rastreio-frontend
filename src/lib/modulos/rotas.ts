// src/lib/modulos/rotas.ts
//
// Regras PURAS (sem rede) que ligam uma página do painel ao módulo que a
// governa. Espelha, no nível das páginas, internal/modulos/rotas.go do backend
// (Parte 9). Quem decide é sempre o servidor: isto só serve para o front
// mostrar o aviso certo e a página de assinatura do módulo certo.

import type { ModuloId, RecursoModulo } from '@/types/modulos';

/** Página da assinatura (Minha assinatura / Módulos), reservada à academia. */
export const ROTA_ASSINATURA = '/assinatura';

/** Página de assinatura de um módulo (planos, preços e, na Parte 10, a contratação). */
export const rotaAssinaturaDoModulo = (modulo: ModuloId): string => `${ROTA_ASSINATURA}/${modulo}`;

const dentroDe = (pathname: string, prefixo: string) => pathname === prefixo || pathname.startsWith(`${prefixo}/`);

/** Prefixo da página → módulo (o mais específico primeiro). */
const MODULO_DA_PAGINA: ReadonlyArray<readonly [string, ModuloId]> = [
  ['/financas', 'financas'],
  ['/pagamentos', 'financas'],
  ['/facturacao', 'facturacao'],
  ['/servicos-extras', 'servicos'],
  ['/comunicacao', 'comunicacao'],
  ['/estudantes', 'gestao_academica'],
  ['/gerenciamento', 'gestao_academica'],
  ['/notas', 'gestao_academica'],
  ['/faltas', 'gestao_academica'],
  ['/avaliacoes', 'gestao_academica'],
  ['/solicitacoes', 'gestao_academica'],
  ['/professores', 'gestao_academica'],
  ['/professor', 'gestao_academica'],
  ['/configuracoes/ano-letivo', 'gestao_academica'],
  ['/configuracoes/anos-academicos', 'gestao_academica'],
  ['/configuracoes/categorias-nota', 'gestao_academica'],
  ['/configuracoes/matricula', 'gestao_academica'],
  ['/configuracoes/regras-avaliacao-final', 'gestao_academica'],
];

/**
 * Página → recurso que um plano (a demonstração) pode excluir. Vazio desde a Tarefa 52: o cadastro de
 * estudantes funciona na demonstração; o que ela exclui é o ENVIO de credenciais, e a página
 * /estudantes/credenciais mostra isso sozinha (abre com ou sem o módulo pago).
 */
const RECURSO_DA_PAGINA: ReadonlyArray<readonly [string, RecursoModulo]> = [];

/** Módulo da página, ou null quando a página não pertence a nenhum módulo (conta, perfil, assinatura, admin). */
export function moduloDaRota(pathname: string): ModuloId | null {
  const achou = MODULO_DA_PAGINA.find(([prefixo]) => dentroDe(pathname, prefixo));
  return achou ? achou[1] : null;
}

/** Recurso da página, ou null. */
export function recursoDaRota(pathname: string): RecursoModulo | null {
  const achou = RECURSO_DA_PAGINA.find(([prefixo]) => dentroDe(pathname, prefixo));
  return achou ? achou[1] : null;
}

export const NOME_DO_MODULO: Record<ModuloId, string> = {
  gestao_academica: 'Gestão Académica',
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
