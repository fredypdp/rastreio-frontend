// src/context/SubtelaContext.tsx
//
// Tarefa 53 — nenhum formulário usa modal/pop-up: abre numa SUBTELA. A subtela ocupa o lugar
// do conteúdo da página (a lista fica escondida, não desmontada: filtros, página e seleção
// continuam como estavam quando se volta) e tem o botão "Voltar" padrão.
//
// O layout do painel monta o <SubtelaProvider> e o <SubtelaAnfitriao>; qualquer componente
// abre uma subtela com <Subtela isOpen onClose>. Fora do layout do painel (sem anfitrião) a
// subtela aparece no próprio lugar, para nunca perder o formulário.
"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

interface SubtelaCtx {
  anfitriao: HTMLElement | null;
  definirAnfitriao: (el: HTMLElement | null) => void;
  abertas: number;
  registrar: () => () => void;
}

const Contexto = createContext<SubtelaCtx | null>(null);

export function SubtelaProvider({ children }: { children: React.ReactNode }) {
  const [anfitriao, setAnfitriao] = useState<HTMLElement | null>(null);
  const [abertas, setAbertas] = useState(0);
  const registrar = useCallback(() => {
    setAbertas((n) => n + 1);
    return () => setAbertas((n) => Math.max(0, n - 1));
  }, []);
  const valor = useMemo<SubtelaCtx>(
    () => ({ anfitriao, definirAnfitriao: setAnfitriao, abertas, registrar }),
    [anfitriao, abertas, registrar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** null fora do layout do painel. */
export function useSubtelaContext(): SubtelaCtx | null {
  return useContext(Contexto);
}

/** Onde as subtelas aparecem (um <div> no layout, acima do conteúdo da página). */
export function SubtelaAnfitriao() {
  const ctx = useSubtelaContext();
  return <div ref={ctx?.definirAnfitriao} data-subtela-anfitriao="" />;
}

/** Envolve o conteúdo da página: fica escondido (e montado) enquanto há subtela aberta. */
export function ConteudoDaPagina({ children }: { children: React.ReactNode }) {
  const ctx = useSubtelaContext();
  return <div hidden={!!ctx && ctx.abertas > 0}>{children}</div>;
}
