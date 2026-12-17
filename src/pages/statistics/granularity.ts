import type { StatsGranularity } from '../../types/statistics'

export const GRANULARITY_OPTIONS: Array<{ value: StatsGranularity; label: string }> = [
  { value: 'MONTHLY', label: 'Mensual' },
  { value: 'QUARTERLY', label: 'Trimestral' },
  { value: 'SEMIANNUAL', label: 'Semestral' },
  { value: 'YEARLY', label: 'Anual' },
]
