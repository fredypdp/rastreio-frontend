"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { tokenStorage } from "@/lib/api";

/**
 * Quem já tem sessão iniciada segue direto para o painel, como acontecia
 * antes. É um componente à parte para a landing em si poder ser renderizada
 * no servidor (necessário para os motores de busca lerem o conteúdo).
 */
export default function RedirecionarSeAutenticado() {
  const router = useRouter();

  useEffect(() => {
    if (tokenStorage.get()) {
      router.replace("/painel");
    }
  }, [router]);

  return null;
}
