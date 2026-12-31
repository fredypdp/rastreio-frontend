// src/components/contas/PermissoesPicker.tsx
"use client";

import React, { useMemo } from 'react';
import CaixaDeSelecao from '@/components/form/input/CaixaDeSelecao';
import type { PermissaoCatalogo } from '@/types/contas';

interface Props {
  catalogo: PermissaoCatalogo[];
  /** Chaves escolhidas (as implicadas entram automaticamente). */
  valor: string[];
  onChange: (chaves: string[]) => void;
  disabled?: boolean;
}

/** Fecho das implicações: gerir → ver. Espelha permissoes.Normalizar do servidor. */
export function expandirImplicadas(catalogo: PermissaoCatalogo[], chaves: string[]): string[] {
  const porChave = new Map(catalogo.map((p) => [p.chave, p]));
  const saida = new Set<string>();
  chaves.forEach((c) => {
    if (!porChave.has(c)) return;
    saida.add(c);
    (porChave.get(c)?.implica ?? []).forEach((i) => saida.add(i));
  });
  return Array.from(saida).sort();
}

/**
 * Seleção das permissões do secretário, agrupada por área, com caixas de seleção em cartão
 * (Tarefa 53): a linha inteira é clicável, cada grupo tem "marcar o grupo todo" e um contador, e
 * marcar "gerir" marca "ver" e o trava enquanto "gerir" estiver marcado. O servidor valida de
 * novo: chave fora do catálogo é recusada.
 */
export default function PermissoesPicker({ catalogo, valor, onChange, disabled }: Props) {
  const grupos = useMemo(() => {
    const mapa = new Map<string, PermissaoCatalogo[]>();
    catalogo.forEach((p) => mapa.set(p.grupo, [...(mapa.get(p.grupo) ?? []), p]));
    return Array.from(mapa.entries());
  }, [catalogo]);

  const marcadas = useMemo(() => new Set(valor), [valor]);
  // "ver" travado: alguma permissão marcada que o implica.
  const travadas = useMemo(() => {
    const t = new Set<string>();
    catalogo.forEach((p) => {
      if (marcadas.has(p.chave)) (p.implica ?? []).forEach((i) => t.add(i));
    });
    return t;
  }, [catalogo, marcadas]);

  const alternar = (chave: string) => {
    const proximas = new Set(valor);
    if (proximas.has(chave)) proximas.delete(chave);
    else proximas.add(chave);
    onChange(expandirImplicadas(catalogo, Array.from(proximas)));
  };

  const alternarGrupo = (itens: PermissaoCatalogo[], marcar: boolean) => {
    const proximas = new Set(valor);
    itens.forEach((p) => (marcar ? proximas.add(p.chave) : proximas.delete(p.chave)));
    // Ao desmarcar, o que ainda é implicado por outra permissão marcada volta pelo fecho.
    onChange(expandirImplicadas(catalogo, Array.from(proximas)));
  };

  const todas = valor.length === catalogo.length && catalogo.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CaixaDeSelecao
          checked={todas}
          disabled={disabled}
          onChange={() => onChange(todas ? [] : catalogo.map((p) => p.chave))}
          rotulo="Todas as permissões"
          descricao="O secretário faz tudo o que a instituição pode fazer, menos gerir outros secretários."
          className="sm:max-w-md"
        />
        <span className="text-sm text-gray-600 dark:text-gray-300" aria-live="polite">
          {valor.length} de {catalogo.length} permissões
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {grupos.map(([grupo, itens]) => {
          const marcadasNoGrupo = itens.filter((p) => marcadas.has(p.chave)).length;
          const completo = marcadasNoGrupo === itens.length;
          return (
            <fieldset key={grupo} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
              <legend className="sr-only">{grupo}</legend>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h5 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {grupo} <span className="font-normal normal-case">({marcadasNoGrupo}/{itens.length})</span>
                </h5>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => alternarGrupo(itens, !completo)}
                  className="text-xs font-medium text-brand-600 hover:underline disabled:opacity-50 dark:text-brand-400"
                >
                  {completo ? "Limpar o grupo" : "Marcar o grupo"}
                </button>
              </div>
              <div className="space-y-1.5">
                {itens.map((p) => (
                  <CaixaDeSelecao
                    key={p.chave}
                    compacta
                    checked={marcadas.has(p.chave)}
                    disabled={disabled || travadas.has(p.chave)}
                    onChange={() => alternar(p.chave)}
                    rotulo={p.rotulo}
                    descricao={travadas.has(p.chave) ? `${p.descricao} (incluída por outra permissão marcada)` : p.descricao}
                  />
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
