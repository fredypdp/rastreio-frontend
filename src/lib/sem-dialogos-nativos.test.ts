// Guarda (Plano 2, Partes 14 e 29): o painel não usa as caixas nativas do navegador. Confirmação e
// aviso são `useConfirmacao`; texto é `<SubtelaDeTexto>`.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

function fontes(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const full = path.join(dir, f);
    if (statSync(full).isDirectory()) fontes(full, out);
    else if (/\.tsx?$/.test(f) && !/\.test\./.test(f)) out.push(full);
  }
  return out;
}

const semComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const NATIVO = /window\.(confirm|prompt|alert)\b|(^|[^.\w])(alert|confirm|prompt)\(/m;

describe('sem caixas nativas do navegador', () => {
  it('nenhum arquivo chama alert, confirm ou prompt', () => {
    const achados = fontes('src').filter((f) => NATIVO.test(semComentarios(readFileSync(f, 'utf8'))));
    expect(achados).toEqual([]);
  });
});
