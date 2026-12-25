"use client";

import { useEffect, useState } from "react";
import { useUserType } from "@/hooks/useRoutePermission";
import { encarregadosService } from "@/lib/api/encarregados-service";
import { formatApiError } from "@/lib/api/client";

/**
 * Parte 9: a academia aceita passaporte como documento de identificação? Ligado
 * por padrão. Só a conta da própria academia muda (o servidor recusa o secretário).
 */
export default function PassaporteSettingsCard() {
  const { user } = useUserType();
  const somenteLeitura = user?.tipo !== "academia";
  const [aceita, setAceita] = useState<boolean | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let cancelado = false;
    encarregadosService.lerAceitaPassaporte()
      .then((r) => { if (!cancelado) setAceita(r.aceita_passaporte); })
      .catch((e) => { if (!cancelado) setErro(formatApiError(e, "Não foi possível ler a configuração.")); });
    return () => { cancelado = true; };
  }, []);

  const alterar = async (valor: boolean) => {
    setErro(null);
    setSalvando(true);
    try {
      const r = await encarregadosService.definirAceitaPassaporte(valor);
      setAceita(r.aceita_passaporte);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível guardar a configuração."));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
      <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Documento de identificação</h3>
      <label className="mt-3 flex items-start gap-3 text-sm text-gray-700 dark:text-gray-300">
        <input type="checkbox" className="mt-0.5 h-4 w-4" checked={aceita ?? true} disabled={aceita === null || salvando || somenteLeitura}
          onChange={(e) => alterar(e.target.checked)} />
        <span>Aceitar passaporte no lugar do bilhete de identidade, para estudantes e encarregados.</span>
      </label>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        Desligar não altera quem já foi cadastrado com passaporte; só recusa cadastros novos e trocas para passaporte.
      </p>
      {erro && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
    </section>
  );
}
