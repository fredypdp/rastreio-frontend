// Plano 2, Parte 32 — textos do recálculo da avaliação final. Regras puras, usadas
// pelo selo único (components/avaliacoes/SeloRecalculo.tsx).
import type { AvaliacaoFinal } from '@/types/api';

const GATILHOS: Record<string, string> = {
  nota_lancada: 'uma nota foi lançada',
  nota_corrigida: 'uma nota foi corrigida',
  nota_removida: 'uma nota foi removida',
  falta_lancada: 'uma falta foi lançada',
  falta_corrigida: 'uma falta foi corrigida',
  falta_removida: 'uma falta foi removida',
};

const TIPOS: Record<string, string> = {
  normal: 'avaliação normal',
  exame_recurso: 'exame de recurso',
};

export interface Recalculo {
  data: string;
  /** «Antes: …» ; null quando o resultado anterior não foi guardado. */
  antes: string | null;
  agora: string;
  /** Passou de aprovado para reprovado, ou o contrário. */
  mudouResultado: boolean;
  motivo: string | null;
  avisos: string[];
}

const resultado = (aprovado: boolean, nota?: number | null) =>
  `${aprovado ? 'aprovado' : 'reprovado'}${nota === undefined || nota === null ? '' : `, nota ${nota.toLocaleString('pt-PT', { maximumFractionDigits: 2 })}`}`;

/** O motivo vem como «Recálculo automático (gatilhos): antes: …; agora: …». */
function motivoLegivel(motivo?: string | null): string | null {
  if (!motivo) return null;
  const gatilhos = /\(([a-z_]+(?:, [a-z_]+)*)\)/.exec(motivo)?.[1]?.split(', ') ?? [];
  const frases = gatilhos.map((g) => GATILHOS[g]).filter(Boolean);
  if (frases.length === 0) return motivo;
  const lista = frases.length === 1 ? frases[0] : `${frases.slice(0, -1).join(', ')} e ${frases[frases.length - 1]}`;
  return `Motivo: ${lista}.`;
}

/** null para avaliação nunca recalculada: não se mostra nada. */
export function descreverRecalculo(a: AvaliacaoFinal): Recalculo | null {
  if (!a.recalculada_em) return null;
  const temAnterior = a.aprovado_anterior !== undefined && a.aprovado_anterior !== null;
  const data = new Date(a.recalculada_em);
  return {
    data: Number.isNaN(data.getTime()) ? '' : data.toLocaleDateString('pt-AO'),
    antes: temAnterior ? resultado(a.aprovado_anterior as boolean, a.nota_final_anterior) : null,
    agora: resultado(a.aprovado, a.nota_final),
    mudouResultado: temAnterior && a.aprovado_anterior !== a.aprovado,
    motivo: motivoLegivel(a.motivo_recalculo),
    avisos: (a.avaliacoes_anuladas ?? []).map((tipo) =>
      tipo === 'exame_recurso'
        ? 'O exame de recurso deixou de ser necessário.'
        : `A etapa «${TIPOS[tipo] ?? tipo.replace(/_/g, ' ')}» deixou de se aplicar.`,
    ),
  };
}
