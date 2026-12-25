// src/lib/documento-identificacao.ts
//
// Plano de Atualizações 2, Parte 9 — cada pessoa usa BI OU passaporte, nunca os dois.
// Quem decide é o servidor; aqui é só o aviso antecipado nos formulários.

export type TipoDocumento = 'bi' | 'passaporte';

export const ROTULO_DOCUMENTO: Record<TipoDocumento, string> = {
  bi: 'Bilhete de identidade',
  passaporte: 'Passaporte',
};

/** Número do passaporte como o servidor o guarda: maiúsculas, sem espaços nem hífens. */
export const normalizarPassaporte = (valor: string) => valor.toUpperCase().replace(/[\s-]/g, '');

/** 6 a 9 letras ou números (campo da zona de leitura ótica), com pelo menos um número. */
export const passaporteValido = (valor: string) => /^(?=.*\d)[A-Z0-9]{6,9}$/.test(normalizarPassaporte(valor));

export const normalizarNumeroDocumento = (tipo: TipoDocumento, valor: string) =>
  tipo === 'passaporte' ? normalizarPassaporte(valor) : valor.trim().toUpperCase();

/** Mensagem de erro do número, ou null quando está bom (vazio não é erro aqui). */
export function erroDoNumero(tipo: TipoDocumento, valor: string): string | null {
  if (!valor.trim()) return null;
  if (tipo === 'passaporte' && !passaporteValido(valor)) return 'O número do passaporte tem de 6 a 9 letras ou números.';
  return null;
}

export const arquivoDoEstudante = (tipo: TipoDocumento) =>
  tipo === 'passaporte' ? 'passaporte_estudante' as const : 'bi_estudante' as const;

export const arquivoDoEncarregado = (tipo: TipoDocumento) =>
  tipo === 'passaporte' ? 'passaporte_encarregado' as const : 'bi_encarregado' as const;

/** O documento como as respostas da API o mostram. */
export interface DocumentoDaConta {
  tipo: TipoDocumento | null;
  numero?: string | null;
  completo: boolean;
  download_url?: string;
}

export function textoDoDocumento(doc?: DocumentoDaConta | null): string {
  if (!doc?.tipo) return 'Sem documento';
  const base = `${ROTULO_DOCUMENTO[doc.tipo]}${doc.numero ? ` ${doc.numero}` : ''}`;
  return doc.completo ? base : `${base} (falta o PDF)`;
}
