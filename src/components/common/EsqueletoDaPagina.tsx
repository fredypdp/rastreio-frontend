// src/components/common/EsqueletoDaPagina.tsx
//
// Conteúdo de espera de uma página do painel: a página abre já e desenha-se
// quando os dados chegam. Não mostra nada que dependa de quem a abre.

export default function EsqueletoDaPagina({ aviso = "Carregando..." }: { aviso?: string }) {
  const barra = "animate-pulse rounded bg-gray-200 dark:bg-gray-700";
  return (
    <div role="status" aria-busy="true" className="space-y-5">
      <span className="sr-only">{aviso}</span>
      <div className={`h-7 w-48 ${barra}`} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
          <div className={`h-5 w-40 ${barra}`} />
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={`h-4 w-3/4 ${barra}`} />
            <div className={`h-4 w-2/3 ${barra}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
