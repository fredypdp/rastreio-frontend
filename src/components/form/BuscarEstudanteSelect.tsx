"use client";

import SearchableSelect from "@/components/form/SearchableSelect";
import { consultasService } from "@/lib/api";

/**
 * Tarefa 111 — busca de estudante por Código, nome, BI, telefone ou e-mail (GET /estudantes?busca=,
 * que casa contra as 5 colunas no servidor). Só configura o SearchableSelect.
 */
export type BuscarEstudanteSelectProps = {
  codigoAcademia: string;
  value: string;
  onChange: (codigoEstudante: string) => void;
  placeholder?: string;
  isClearable?: boolean;
  isDisabled?: boolean;
  inputId?: string;
  name?: string;
  error?: string;
};

export default function BuscarEstudanteSelect({
  codigoAcademia,
  onChange,
  placeholder = "Buscar por código, nome, BI, telefone ou e-mail...",
  isClearable = true,
  ...resto
}: BuscarEstudanteSelectProps) {
  const buscar = async (termo: string) => {
    if (!codigoAcademia) return [];
    const r = await consultasService.listarEstudantes({ codigo_academia: codigoAcademia, busca: termo, limit: 10, offset: 0 });
    return r.estudantes.map((e) => ({ value: e.codigo_estudante, label: `${e.nome || e.codigo_estudante} (${e.codigo_estudante})` }));
  };

  return <SearchableSelect {...resto} ariaLabel="Estudante" onChange={onChange} onSearch={buscar} placeholder={placeholder} isClearable={isClearable} />;
}
