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
import ModuloOcultoBloqueio from "@/components/modulos/ModuloOcultoBloqueio";
import EsqueletoDaPagina from "@/components/common/EsqueletoDaPagina";

export default function BloqueioDeAcoes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { aplicavel, carregando, inativo, estado, situacaoDoModulo } = useModulos();
  const modulo = moduloDaRota(pathname);
  const recurso = recursoDaRota(pathname);

  // Numa página de módulo ainda não se sabe se a academia a pode ver: esperar sem mostrar nada
  // dela. Sem resposta do servidor (erro) mostra-se, porque quem bloqueia é ele.
  if (aplicavel && carregando && modulo) return <EsqueletoDaPagina />;

  // Módulo nunca usado: nada da página é mostrado (nem para consulta); só o bloqueio genérico.
  const oculto = aplicavel && !carregando && !!modulo && situacaoDoModulo(modulo) === "oculto";
  if (oculto) return <ModuloOcultoBloqueio />;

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
