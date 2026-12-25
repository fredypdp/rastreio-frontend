"use client";

import React from "react";
import { useParams } from "next/navigation";
import DetalheEncarregado from "@/components/encarregados/DetalheEncarregado";

export default function EncarregadoPage() {
  const { codigo } = useParams<{ codigo: string }>();
  return <DetalheEncarregado codigo={decodeURIComponent(codigo)} />;
}
