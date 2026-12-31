// A Vercel instala com yarn 1, que NÃO instala dependências de par; o npm instala-as sozinho e
// esconde a falta (o build passava aqui e falhava lá com "Module not found"). Toda dependência de
// par obrigatória de um pacote da KendoReact tem de estar no package.json.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = path.resolve(__dirname, '..', '..');
const ler = (...partes: string[]) => JSON.parse(readFileSync(path.join(RAIZ, ...partes), 'utf8'));

describe('dependências de par da KendoReact', () => {
  it('estão todas declaradas no package.json', () => {
    const { dependencies } = ler('package.json') as { dependencies: Record<string, string> };
    const emFalta = Object.keys(dependencies)
      .filter((nome) => nome.startsWith('@progress/'))
      .flatMap((nome) => {
        const pacote = ler('node_modules', nome, 'package.json');
        return Object.keys(pacote.peerDependencies ?? {})
          .filter((par) => !pacote.peerDependenciesMeta?.[par]?.optional && !dependencies[par])
          .map((par) => `${nome} precisa de ${par}`);
      });
    expect(emFalta).toEqual([]);
  });
});
