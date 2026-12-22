"use client";
// Pedido de um texto (motivo, observação, nome novo) numa SUBTELA, no lugar de `window.prompt`
// (regra 17: nenhum formulário em modal). "Cancelar" e "Voltar" nunca executam a ação.
import { useState } from "react";
import { Subtela } from "@/components/ui/subtela";
import Button from "@/components/ui/button/Button";

interface Props {
  titulo: string;
  descricao?: string;
  rotulo: string;
  obrigatorio?: boolean;
  valorInicial?: string;
  maximo?: number;
  confirmar: string;
  perigo?: boolean;
  onConfirmar: (texto: string) => void;
  onFechar: () => void;
}

export default function SubtelaDeTexto({ titulo, descricao, rotulo, obrigatorio, valorInicial = "", maximo = 500, confirmar, perigo, onConfirmar, onFechar }: Props) {
  const [texto, setTexto] = useState(valorInicial);
  const valido = !obrigatorio || texto.trim().length > 0;
  return (
    <Subtela isOpen onClose={onFechar} className="max-w-[520px] p-5 lg:p-8">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{titulo}</h3>
      {descricao && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{descricao}</p>}
      <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {rotulo}
        {obrigatorio ? " *" : " (opcional)"}
        <textarea
          value={texto}
          maxLength={maximo}
          rows={3}
          onChange={(e) => setTexto(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:text-white/90"
        />
      </label>
      <div className="mt-5 flex justify-end gap-3">
        <Button type="button" variant="outline" size="sm" onClick={onFechar}>Cancelar</Button>
        <Button type="button" variant={perigo ? "danger" : "primary"} size="sm" disabled={!valido} onClick={() => onConfirmar(texto.trim())}>
          {confirmar}
        </Button>
      </div>
    </Subtela>
  );
}
