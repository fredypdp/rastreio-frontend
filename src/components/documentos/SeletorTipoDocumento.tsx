"use client";

import React from "react";
import Label from "@/components/form/Label";
import { ROTULO_DOCUMENTO, type TipoDocumento } from "@/lib/documento-identificacao";

/** Escolha BI ou passaporte (Parte 9). Sem passaporte na academia, mostra só o BI. */
export default function SeletorTipoDocumento({
  id, rotulo, value, onChange, aceitaPassaporte = true,
}: {
  id: string;
  rotulo: string;
  value: TipoDocumento;
  onChange: (tipo: TipoDocumento) => void;
  aceitaPassaporte?: boolean;
}) {
  const tipos: TipoDocumento[] = aceitaPassaporte || value === "passaporte" ? ["bi", "passaporte"] : ["bi"];
  return (
    <div>
      <Label htmlFor={id}>{rotulo}</Label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as TipoDocumento)}
        className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
      >
        {tipos.map((t) => <option key={t} value={t}>{ROTULO_DOCUMENTO[t]}</option>)}
      </select>
    </div>
  );
}
