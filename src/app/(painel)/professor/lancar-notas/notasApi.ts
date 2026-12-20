import { professorAreaService } from '@/lib/api';
import type { AsyncBatchResponse } from '@/lib/api';
import type { RegistrarNotasRequest } from '@/types/api';
// Plano 2, Parte 2: o lançamento em lote por planilha é do professor (POST /professor/notas/async).
export function registrarNotasBatch(notas: RegistrarNotasRequest[], token?: string): Promise<AsyncBatchResponse> { return professorAreaService.registrarNotasEmLote(notas, token); }
