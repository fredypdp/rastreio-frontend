"use client";
// src/context/ModulosContext.tsx
//
// Parte 9 — módulos ativos da academia onde o usuário atua (GET /modulos/ativos).
// O front só REFLETE: o bloqueio verdadeiro é do back-end (middleware).

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { modulosService } from "@/lib/api/modulos-service";
import { tokenStorage } from "@/lib/api/client";
import { useUserCookie } from "@/hooks/useUserCookie";
import type { EstadoModulo, ModuloId, SituacaoDoModulo } from "@/types/modulos";

interface ModulosContextValue {
  /** Falso para administradores (não têm academia) e enquanto ainda não há usuário. */
  aplicavel: boolean;
  carregando: boolean;
  /** O servidor não respondeu: o front não bloqueia nada (o back-end decide). */
  erro: boolean;
  modulos: EstadoModulo[];
  podeContratar: boolean;
  emDemonstracao: boolean;
  estado: (modulo: ModuloId) => EstadoModulo | undefined;
  /** Só é "inativo" quando já sabemos o estado: carregando/erro nunca bloqueiam. */
  inativo: (modulo: ModuloId) => boolean;
  /**
   * Situação do módulo (ativo, consulta, oculto). Indefinida enquanto carrega, em erro ou para
   * quem não tem academia: nesses casos o front não esconde nem bloqueia nada.
   */
  situacaoDoModulo: (modulo: ModuloId) => SituacaoDoModulo | undefined;
  recarregar: () => Promise<void>;
}

const VAZIO: ModulosContextValue = {
  aplicavel: false,
  carregando: false,
  erro: false,
  modulos: [],
  podeContratar: false,
  emDemonstracao: false,
  estado: () => undefined,
  inativo: () => false,
  situacaoDoModulo: () => undefined,
  recarregar: async () => {},
};

const ModulosContext = createContext<ModulosContextValue>(VAZIO);

/** Reconsulta o estado, no máximo, a cada tanto ao mudar de página ou voltar à aba. */
const INTERVALO_MINIMO_MS = 15_000;

export function ModulosProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: carregandoUsuario } = useUserCookie();
  const pathname = usePathname();
  const aplicavel = !!user && user.tipo !== "admin";
  // Enquanto o servidor não responde uma vez, não se sabe que módulos a academia tem.
  const [respondido, setRespondido] = useState(false);
  const carregando = !respondido;
  const [erro, setErro] = useState(false);
  const [modulos, setModulos] = useState<EstadoModulo[]>([]);
  const [podeContratar, setPodeContratar] = useState(false);
  const [emDemonstracao, setEmDemonstracao] = useState(false);
  const ultimaConsulta = useRef(0);

  const recarregar = useCallback(async () => {
    if (!tokenStorage.get()) return;
    ultimaConsulta.current = Date.now();
    try {
      const r = await modulosService.ativos();
      setModulos(r.data.modulos ?? []);
      setPodeContratar(!!r.data.pode_contratar);
      setEmDemonstracao(!!r.data.em_demonstracao);
      setErro(false);
    } catch {
      setErro(true);
    } finally {
      setRespondido(true);
    }
  }, []);

  useEffect(() => {
    if (carregandoUsuario || !aplicavel) return;
    if (Date.now() - ultimaConsulta.current < INTERVALO_MINIMO_MS && ultimaConsulta.current !== 0) return;
    void recarregar();
  }, [carregandoUsuario, aplicavel, pathname, recarregar]);

  useEffect(() => {
    if (!aplicavel) return;
    const aoVoltar = () => {
      if (document.visibilityState === "visible" && Date.now() - ultimaConsulta.current >= INTERVALO_MINIMO_MS) void recarregar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, [aplicavel, recarregar]);

  const valor = useMemo<ModulosContextValue>(() => {
    const estado = (modulo: ModuloId) => modulos.find((m) => m.modulo === modulo);
    return {
      aplicavel,
      carregando: aplicavel && carregando,
      erro,
      modulos,
      podeContratar,
      emDemonstracao,
      estado,
      inativo: (modulo) => {
        if (!aplicavel || carregando || erro) return false;
        const e = estado(modulo);
        return !!e && !e.ativo;
      },
      situacaoDoModulo: (modulo) => {
        if (!aplicavel || carregando || erro) return undefined;
        const e = estado(modulo);
        if (!e) return undefined;
        return e.situacao ?? (e.ativo ? "ativo" : "consulta");
      },
      recarregar,
    };
  }, [aplicavel, carregando, erro, modulos, podeContratar, emDemonstracao, recarregar]);

  return <ModulosContext.Provider value={valor}>{children}</ModulosContext.Provider>;
}

export function useModulos(): ModulosContextValue {
  return useContext(ModulosContext);
}
