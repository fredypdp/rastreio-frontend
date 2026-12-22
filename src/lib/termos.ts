/**
 * Glossário do sistema (Plano de Atualizações 2, Parte 12).
 *
 * - "Matéria disciplinar" (e "matéria") vira "Disciplina" nas escolas e para os
 *   estudantes do nível escolar, e "Cadeira" no ensino superior.
 * - "Plataforma de gestão" vira "sistema de gestão".
 *
 * É só EXIBIÇÃO: nomes de campo, rotas e identificadores (`materia_id`,
 * `/academia/materia`) não mudam. O termo vem do NÍVEL DA ACADEMIA, nunca fixo
 * na tela. Onde não há academia no contexto (administradores) usa-se
 * "Disciplina/Cadeira". Espelha `internal/termos` do back-end.
 */

export type NivelParaTermos = 'escola' | 'escolar' | 'superior' | string | null | undefined;

export interface TermosDisciplina {
  /** "disciplina" | "cadeira" | "disciplina/cadeira" */
  disciplina: string;
  /** "disciplinas" | "cadeiras" | "disciplinas/cadeiras" */
  disciplinas: string;
  /** "Disciplina" | "Cadeira" | "Disciplina/Cadeira" */
  Disciplina: string;
  /** "Disciplinas" | "Cadeiras" | "Disciplinas/Cadeiras" */
  Disciplinas: string;
}

function singular(nivel: NivelParaTermos): string {
  switch ((nivel ?? '').toString().trim().toLowerCase()) {
    case 'escola':
    case 'escolar':
      return 'Disciplina';
    case 'superior':
      return 'Cadeira';
    default:
      return 'Disciplina/Cadeira';
  }
}

const plural = (termo: string): string => termo.split('/').map((p) => `${p}s`).join('/');

/** Os quatro formatos do termo para o nível (nível vazio = "Disciplina/Cadeira"). */
export function termosDisciplina(nivel?: NivelParaTermos): TermosDisciplina {
  const S = singular(nivel);
  const P = plural(S);
  return { disciplina: S.toLowerCase(), disciplinas: P.toLowerCase(), Disciplina: S, Disciplinas: P };
}

/** Nível da academia a que o perfil (cookie `user`) pertence, quando há. */
export function nivelDoPerfil(user: unknown): string | undefined {
  const u = user as
    | {
        academia?: { nivel?: string };
        estudante?: { academia_info?: { nivel?: string }; academia?: { nivel?: string } };
      }
    | null
    | undefined;
  return u?.academia?.nivel ?? u?.estudante?.academia_info?.nivel ?? u?.estudante?.academia?.nivel ?? undefined;
}

const OCORRENCIA = /mat[eé]ria(s?)(?:\s+disciplinar(?:es)?)?/gi;

/**
 * Aplica o glossário a um texto que vem de fora (por exemplo, uma mensagem da
 * API que o back-end não pôde ajustar). Não toca identificadores
 * (`materia_id`, `/academia/materia`) nem palavras como "material".
 */
export function aplicarTermos(texto: string, nivel?: NivelParaTermos): string {
  if (!texto) return texto;
  const t = termosDisciplina(nivel);
  return texto.replace(OCORRENCIA, (achado: string, s: string, offset: number, tudo: string) => {
    const antes = offset > 0 ? tudo[offset - 1] : '';
    const depois = tudo[offset + achado.length] ?? '';
    if (/[\w/.\-_]/.test(antes) || /[\w_]/.test(depois)) return achado;
    const maiuscula = achado[0] === achado[0].toUpperCase() && achado[0] !== achado[0].toLowerCase();
    const plur = s === 's';
    if (maiuscula) return plur ? t.Disciplinas : t.Disciplina;
    return plur ? t.disciplinas : t.disciplina;
  });
}

/** Troca "plataforma de gestão" por "sistema de gestão" (qualquer caixa). */
export function aplicarSistemaDeGestao(texto: string): string {
  return texto.replace(/plataforma(\s+de\s+gest)/gi, (m, resto: string) => (m[0] === 'P' ? 'Sistema' : 'sistema') + resto);
}
