import { redirect } from "next/navigation";

// Tarefa 53: o gerenciamento dos módulos saiu de Configurações; o endereço antigo continua a
// funcionar (favoritos) e leva para o novo.
export default function Page() {
  redirect("/modulos/precos");
}
