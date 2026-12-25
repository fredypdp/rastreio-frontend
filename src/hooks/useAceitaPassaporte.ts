'use client';

import { useEffect, useState } from 'react';
import { encarregadosService } from '@/lib/api/encarregados-service';

/**
 * Parte 9: a academia aceita passaporte? (padrão: sim). Enquanto não se sabe, ou
 * se a consulta falhar, mostra a opção: quem decide é o servidor.
 */
export function useAceitaPassaporte(ativo = true): boolean {
  const [aceita, setAceita] = useState(true);
  useEffect(() => {
    if (!ativo) return;
    let cancelado = false;
    encarregadosService.lerAceitaPassaporte()
      .then((r) => { if (!cancelado) setAceita(r.aceita_passaporte !== false); })
      .catch(() => {});
    return () => { cancelado = true; };
  }, [ativo]);
  return aceita;
}
