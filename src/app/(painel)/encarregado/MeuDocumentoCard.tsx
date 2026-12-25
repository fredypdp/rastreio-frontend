"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";
import FormTrocarDocumento from "@/components/documentos/FormTrocarDocumento";
import { encarregadosService } from "@/lib/api/encarregados-service";
import { formatApiError } from "@/lib/api/client";

/** O documento do próprio encarregado (Parte 9): ver o PDF guardado e substituí-lo. */
export default function MeuDocumentoCard() {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const ver = async () => {
    setErro(null);
    try {
      const link = URL.createObjectURL(await encarregadosService.baixarMeuDocumento());
      window.open(link, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(link), 60_000);
    } catch (e) {
      setErro(formatApiError(e, "Ainda não há documento guardado."));
    }
  };

  return (
    <section className="mb-5 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Meu documento de identificação</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={ver}>Ver documento</Button>
        <Button size="sm" variant="outline" onClick={() => setAberto((v) => !v)}>{aberto ? "Fechar" : "Atualizar documento"}</Button>
      </div>
      {erro && <p className="mt-3 text-sm text-red-700 dark:text-red-300">{erro}</p>}
      {aberto && <div className="mt-4"><FormTrocarDocumento onEnviar={encarregadosService.definirMeuDocumento} /></div>}
    </section>
  );
}
