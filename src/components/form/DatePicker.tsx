"use client";
// src/components/form/DatePicker.tsx
//
// Parte 42 do Plano 2 — o ÚNICO campo de data do sistema, e o único ficheiro que importa a KendoReact
// (só os componentes gratuitos). Entra e sai "AAAA-MM-DD"; o dia é montado e lido no fuso local, sem
// passar por UTC, para nunca saltar de dia. Na tela: DD/MM/AAAA, em português.

import { useId } from "react";
import { DatePicker as KendoDatePicker, type DatePickerChangeEvent } from "@progress/kendo-react-dateinputs";
import { IntlProvider, LocalizationProvider, load, loadMessages } from "@progress/kendo-react-intl";
import likelySubtags from "cldr-core/supplemental/likelySubtags.json";
import currencyData from "cldr-core/supplemental/currencyData.json";
import weekData from "cldr-core/supplemental/weekData.json";
import numbers from "cldr-numbers-full/main/pt-AO/numbers.json";
import gregoriano from "cldr-dates-full/main/pt-AO/ca-gregorian.json";
import camposDeData from "cldr-dates-full/main/pt-AO/dateFields.json";
import Label from "./Label";
import "./datepicker/kendo.css";
import "./datepicker/tema.css";

const IDIOMA = "pt-AO";

load(likelySubtags, currencyData, weekData, numbers, gregoriano, camposDeData);
loadMessages(
  {
    calendar: { today: "Hoje", titleAriaLabel: "Ver o período" },
    datepicker: { toggleCalendar: "Abrir o calendário", selectDate: "Escolher a data" },
    dateinput: { increment: "Aumentar", decrement: "Diminuir", clear: "Limpar" },
  },
  IDIOMA,
);

/** "AAAA-MM-DD" → meia-noite local desse dia; qualquer outra coisa → sem data. */
export function paraData(valor?: string | null): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor ?? "");
  if (!partes) return null;
  const [ano, mes, dia] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const data = new Date(2000, 0, 1);
  data.setFullYear(ano, mes - 1, dia); // o construtor trataria os anos 0–99 como 1900+
  return data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia ? data : null;
}

export function paraIso(data: Date | null | undefined): string {
  if (!data || Number.isNaN(data.getTime())) return "";
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${String(data.getFullYear()).padStart(4, "0")}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

export interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (valor: string) => void;
  /** Rótulo desenhado pelo próprio campo; sem ele, quem chama põe o rótulo ou `ariaLabel`. */
  label?: string;
  ariaLabel?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
}

export default function DatePicker({ id, value, onChange, label, ariaLabel, min, max, disabled, required, error }: DatePickerProps) {
  const gerado = useId();
  const campo = id ?? gerado;
  return (
    <div>
      {label && <Label htmlFor={campo}>{label}{required && !label.includes("*") ? " *" : ""}</Label>}
      <LocalizationProvider language={IDIOMA}>
        <IntlProvider locale={IDIOMA}>
          <KendoDatePicker
            id={campo}
            className={error ? "campo-de-data campo-de-data-erro" : "campo-de-data"}
            ariaLabel={ariaLabel ?? label}
            value={paraData(value)}
            onChange={(e: DatePickerChangeEvent) => onChange(paraIso(e.value))}
            format="dd/MM/yyyy"
            formatPlaceholder={{ day: "dd", month: "mm", year: "aaaa" }}
            min={paraData(min) ?? new Date(1900, 0, 1)}
            max={paraData(max) ?? new Date(2099, 11, 31)}
            disabled={disabled}
            width="100%"
          />
        </IntlProvider>
      </LocalizationProvider>
      {error && <p className="mt-1.5 text-xs text-error-500">{error}</p>}
    </div>
  );
}

/** Último dia aceite numa data de nascimento. */
export function ontemIso(): string {
  const data = new Date();
  data.setDate(data.getDate() - 1);
  return paraIso(data);
}
