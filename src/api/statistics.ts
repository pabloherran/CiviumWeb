import { apiClient, PDF_TIMEOUT_MS } from './client'
import type { Statistics, StatisticsFilters } from '../types/statistics'

/**
 * Los filtros son acumulables: cada categoría/estado/municipio seleccionado
 * se manda como parámetro de query repetido (mismo formato que espera
 * StatisticsRoutes.kt en el backend), no como una lista separada por comas.
 */
export async function getStatistics(filters: StatisticsFilters): Promise<Statistics> {
  const params = new URLSearchParams()
  filters.categories?.forEach((c) => params.append('category', c))
  filters.statuses?.forEach((s) => params.append('status', s))
  filters.municipalityIds?.forEach((m) => params.append('municipalityId', m))
  if (filters.granularity) params.set('granularity', filters.granularity)

  const { data } = await apiClient.get<Statistics>('estadisticas', { params })
  return data
}

// Exporta a PDF las estadísticas del periodo actual (según granularity) con
// los mismos filtros activos en pantalla. El backend recalcula el rango de
// fechas (desde el inicio del periodo hasta ahora) — aquí solo se reenvían
// los filtros, igual que en getStatistics.
export async function exportStatisticsPdf(filters: StatisticsFilters): Promise<Blob> {
  const params = new URLSearchParams()
  filters.categories?.forEach((c) => params.append('category', c))
  filters.statuses?.forEach((s) => params.append('status', s))
  filters.municipalityIds?.forEach((m) => params.append('municipalityId', m))
  if (filters.granularity) params.set('granularity', filters.granularity)

  const { data } = await apiClient.get<Blob>('estadisticas/pdf', {
    params,
    responseType: 'blob',
    timeout: PDF_TIMEOUT_MS,
  })
  return data
}