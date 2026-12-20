import { professorAreaService } from '@/lib/api';
import type { AsyncBatchResponse } from '@/lib/api';
import type { RegistrarFaltasRequest } from '@/types/api';
// Plano 2, Parte 2: o lançamento em lote por planilha é do professor (POST /professor/faltas/async).
export function registrarFaltasBatch(faltas: RegistrarFaltasRequest[], token?: string): Promise<AsyncBatchResponse> { return professorAreaService.registrarFaltasEmLote(faltas, token); }
