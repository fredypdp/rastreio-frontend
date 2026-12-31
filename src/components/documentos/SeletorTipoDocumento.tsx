"use client";

import React from "react";
import Label from "@/components/form/Label";
import { ROTULO_DOCUMENTO, type TipoDocumento } from "@/lib/documento-identificacao";
import SearchableSelect from "@/components/form/SearchableSelect";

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
      <SearchableSelect inputId={id} value={value} onChange={(v) => { if (v) onChange(v as TipoDocumento); }} options={tipos.map((t) => ({ value: t as string, label: ROTULO_DOCUMENTO[t] }))} isSearchable={false} />
    </div>
  );
}
