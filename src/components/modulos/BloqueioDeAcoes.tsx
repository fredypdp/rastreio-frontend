"use client";
// src/components/modulos/BloqueioDeAcoes.tsx
//
// Parte 9 — a navegação é livre, mas as AÇÕES de um módulo inativo (ou de um
// recurso excluído do plano) ficam desativadas: formulários não enviam e os
// botões de envio e os marcados com `data-acao` ficam desativados (ver
// globals.css). É só reflexo: o middleware do back-end continua a ser a
// garantia, e responde "Serviço indisponível no momento" a quem passar por cima.

import { usePathname } from "next/navigation";
import { useModulos } from "@/context/ModulosContext";
import { moduloDaRota, recursoDaRota } from "@/lib/modulos/rotas";

export default function BloqueioDeAcoes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { aplicavel, carregando, inativo, estado } = useModulos();
  const modulo = moduloDaRota(pathname);
  const recurso = recursoDaRota(pathname);

  let bloqueado = false;
  if (aplicavel && !carregando && modulo) {
    bloqueado = inativo(modulo) || (!!recurso && !!estado(modulo)?.recursos_excluidos.includes(recurso));
  }

  return (
    <div
      data-modulo-inativo={bloqueado ? "true" : undefined}
      onSubmitCapture={(e) => {
        if (!bloqueado) return;
        e.preventDefault();
        e.stopPropagation();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    >
      {children}
    </div>
  );
}
