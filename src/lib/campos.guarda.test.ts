// Partes 42 e 43 do Plano 2: o sistema tem UM campo de data e UM seletor. Este teste lê o código e
// reprova qualquer outro.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = path.resolve(__dirname, '..');
const PACOTE = path.resolve(RAIZ, '..', 'package.json');

function ficheiros(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = path.join(pasta, e.name);
    if (e.isDirectory()) return e.name === 'docs' ? [] : ficheiros(caminho);
    return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [caminho] : [];
  });
}

const codigo = ficheiros(RAIZ).map((f) => ({ nome: path.relative(RAIZ, f).replace(/\\/g, '/'), texto: readFileSync(f, 'utf8') }));
const onde = (padrao: RegExp, menos?: string) => codigo.filter((f) => f.nome !== menos && padrao.test(f.texto)).map((f) => f.nome);

describe('datas: só o DatePicker do projeto (Parte 42)', () => {
  it('nenhum campo de data nativo', () => {
    expect(onde(/type\s*=\s*\{?\s*["'](date|datetime-local|month|week)["']/)).toEqual([]);
    // Uma definição de campo com `type: "date"` só vale se quem a desenha usar o DatePicker.
    for (const nome of onde(/\btype:\s*["']date["']/)) {
      expect(codigo.find((f) => f.nome === nome)!.texto, nome).toContain('@/components/form/DatePicker');
    }
  });

  it('só o componente importa a KendoReact, e não há outra biblioteca de datas', () => {
    expect(onde(/from\s+["']@progress\//, 'components/form/DatePicker.tsx')).toEqual([]);
    expect(onde(/["'](flatpickr|react-datepicker|react-day-picker|@mui\/x-date-pickers|pikaday|air-datepicker)/)).toEqual([]);
    const { dependencies } = JSON.parse(readFileSync(PACOTE, 'utf8'));
    expect(Object.keys(dependencies).filter((d) => /flatpickr|datepicker|date-pickers|day-picker/.test(d))).toEqual([]);
  });
});

describe('seletores: só o SearchableSelect (Parte 43)', () => {
  it('nenhum seletor nativo, datalist ou react-select fora do componente', () => {
    expect(onde(/<select[\s>]/)).toEqual([]);
    expect(onde(/<datalist[\s>]/)).toEqual([]);
    expect(onde(/from\s+["']react-select/, 'components/form/SearchableSelect.tsx')).toEqual([]);
  });
});
