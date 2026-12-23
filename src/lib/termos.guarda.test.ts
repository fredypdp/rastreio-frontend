import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Teste-guarda da Parte 12: os termos antigos não voltam em texto visível.
 * "plataforma de gestão" é "sistema de gestão"; "matéria disciplinar" nunca é
 * escrito (o texto passa por useTermos: Disciplina/Cadeira pelo nível da
 * academia). Fora do guarda: comentários, testes e a pasta de documentação.
 */
const RAIZ = join(__dirname, '..', '..');
const PASTAS = ['src', 'public'];
const PROIBIDO = /plataforma\s+de\s+gest|mat[eé]rias?\s+disciplinar/i;

function arquivos(dir: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (nome === 'node_modules' || nome === '.next' || nome === 'docs') continue;
    if (statSync(p).isDirectory()) arquivos(p, saida);
    else if (/\.(tsx?|txt|json|md)$/.test(nome) && !/\.test\.tsx?$/.test(nome) && nome !== 'termos.ts') saida.push(p);
  }
  return saida;
}

function semComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

describe('guarda dos termos', () => {
  it('nenhum texto usa "plataforma de gestão" ou "matéria disciplinar"', () => {
    const achados: string[] = [];
    for (const pasta of PASTAS) {
      for (const f of arquivos(join(RAIZ, pasta))) {
        const bruto = readFileSync(f, 'utf8');
        const texto = /\.tsx?$/.test(f) ? semComentarios(bruto) : bruto;
        texto.split('\n').forEach((linha, i) => {
          if (PROIBIDO.test(linha)) achados.push(`${f.replace(RAIZ + '/', '')}:${i + 1}: ${linha.trim().slice(0, 120)}`);
        });
      }
    }
    expect(achados, `Termos antigos em texto visível:\n${achados.join('\n')}`).toEqual([]);
  });

  it('a grafia é "acadêmico"/"acadêmica" (português do Brasil)', () => {
    const achados = PASTAS.flatMap((pasta) => arquivos(join(RAIZ, pasta))).filter((f) => /acad\u00e9mic/i.test(readFileSync(f, 'utf8')));
    expect(achados.map((f) => f.replace(RAIZ + '/', ''))).toEqual([]);
  });
});
