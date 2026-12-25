import React from "react";
import { Metadata } from "next";
import ListaEncarregados from "@/components/encarregados/ListaEncarregados";

export const metadata: Metadata = { title: "Encarregados" };

export default function EncarregadosPage() {
  return <ListaEncarregados />;
}
