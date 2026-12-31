// Nos textos visíveis usa-se sempre "instituição"; "academia" é o termo técnico (tipo de conta,
// campos, rotas). Este teste lê o código com o compilador do TypeScript e reprova "academia" em
// texto de JSX ou em literais que não sejam identificadores.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const RAIZ = path.resolve(__dirname, '..');
/** "academia" como palavra: não conta dentro de `codigo_academia`, `/academias` ou `ACAO_..._ACADEMIA`. */
const PALAVRA = /(?<![\w/\-.=?&#@])academias?(?![\w\-=])/i;
/** Valores técnicos: o tipo de conta, o contexto financeiro e os nomes de coleções. */
const IDENTIFICADOR = /^['"`]academias?['"`]$/;

function ficheiros(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = path.join(pasta, e.name);
    if (e.isDirectory()) return e.name === 'docs' ? [] : ficheiros(caminho);
    return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [caminho] : [];
  });
}

function textosComAcademia(arquivo: string): string[] {
  const codigo = readFileSync(arquivo, 'utf8');
  const fonte = ts.createSourceFile(arquivo, codigo, ts.ScriptTarget.Latest, true, arquivo.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const achados: string[] = [];
  const visitar = (no: ts.Node) => {
    const texto = ts.isJsxText(no) || ts.isStringLiteral(no) || ts.isNoSubstitutionTemplateLiteral(no)
      || no.kind === ts.SyntaxKind.TemplateHead || no.kind === ts.SyntaxKind.TemplateMiddle || no.kind === ts.SyntaxKind.TemplateTail;
    if (texto) {
      const pai = no.parent;
      const tecnico = ts.isImportDeclaration(pai) || ts.isLiteralTypeNode(pai);
      // `destino` aparece no botão "Voltar para …": aí o identificador é texto visível.
      const visivel = ts.isJsxAttribute(pai) && pai.name.getText(fonte) === 'destino';
      const bruto = no.getText(fonte);
      if (!tecnico && PALAVRA.test(bruto) && (visivel || !IDENTIFICADOR.test(bruto))) {
        const { line } = fonte.getLineAndCharacterOfPosition(no.getStart(fonte));
        achados.push(`${path.relative(RAIZ, arquivo)}:${line + 1} ${bruto.trim().slice(0, 100)}`);
      }
    }
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return achados;
}

describe('termo visível "instituição"', () => {
  it('nenhum texto de interface diz "academia"', () => {
    expect(ficheiros(RAIZ).flatMap(textosComAcademia)).toEqual([]);
  });

  it('o próprio detetor apanha o texto e ignora os identificadores', () => {
    expect(PALAVRA.test("'Dados da academia'")).toBe(true);
    expect(PALAVRA.test("'Academias'")).toBe(true);
    expect(PALAVRA.test("'/academias'")).toBe(false);
    expect(PALAVRA.test("'codigo_academia'")).toBe(false);
    expect(PALAVRA.test("'Situação acadêmica'")).toBe(false);
    expect(IDENTIFICADOR.test("'academia'")).toBe(true);
  });
});
