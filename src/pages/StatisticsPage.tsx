import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { exportStatisticsPdf, getStatistics } from '../api/statistics'
import { getClientMunicipalities } from '../api/admin'
import { useMunicipalityNames } from '../hooks/useMunicipalityNames'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../api/errors'
import type { IncidentCategory, IncidentStatus } from '../types/incident'
import type { StatsGranularity, Statistics } from '../types/statistics'
import { CATEGORY_LABELS, STATUS_LABELS } from '../utils/labels'
import { StatisticsContent } from './statistics/StatisticsContent'
import { MultiSelect } from './statistics/MultiSelect'
import { GRANULARITY_OPTIONS } from './statistics/granularity'
import { ActiveFilters } from './statistics/ActiveFilters'

const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS) as Array<[IncidentCategory, string]>
const STATUS_OPTIONS = Object.entries(STATUS_LABELS) as Array<[IncidentStatus, string]>

/**
 * Filtros combinables (categorías, estados, municipios) + granularidad del
 * gráfico de periodo, todos en la URL (?categorias=&estados=&municipios=&
 * granularidad=), mismo patrón que IncidentsListPage: sobreviven a recargar
 * la página y se pueden compartir con el ayuntamiento tal cual.
 *
 * No hay filtro de rango de fechas en esta v1: los KPIs y los desgloses por
 * categoría/estado reflejan todo el histórico que cumple los filtros. La
 * granularidad solo cambia el tamaño de los "cubos" del gráfico de
 * resueltas por periodo.
 */
export function StatisticsPage() {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'

  const [searchParams, setSearchParams] = useSearchParams()

  const categories = useMemo(
    () =>
      new Set<IncidentCategory>(
        (searchParams.get('categorias')?.split(',').filter(Boolean) as IncidentCategory[]) ?? [],
      ),
    [searchParams],
  )
  const statuses = useMemo(
    () =>
      new Set<IncidentStatus>(
        (searchParams.get('estados')?.split(',').filter(Boolean) as IncidentStatus[]) ?? [],
      ),
    [searchParams],
  )
  const municipios = useMemo(
    () => new Set<string>(searchParams.get('municipios')?.split(',').filter(Boolean) ?? []),
    [searchParams],
  )
  const granularity = (searchParams.get('granularidad') as StatsGranularity | null) ?? 'QUARTERLY'

  /** Actualiza uno o varios filtros en la URL sin apilar historial (replace). */
  function updateFilters(patch: Record<string, string | null>) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        Object.entries(patch).forEach(([key, value]) => {
          if (!value) next.delete(key)
          else next.set(key, value)
        })
        return next
      },
      { replace: true },
    )
  }

  function clearAllFilters() {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('categorias')
        next.delete('estados')
        next.delete('municipios')
        return next
      },
      { replace: true },
    )
  }

  const [stats, setStats] = useState<Statistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    // Debounce: varios filtros marcados seguidos (p. ej. 4-5 categorías en el
    // multiselect) no deben disparar una petición por cada clic — cada una
    // hace un listAll() completo en el backend cuando no hay municipio
    // filtrado. Se espera 300ms de silencio antes de llamar a la API; si el
    // usuario sigue cambiando filtros, el timer anterior se cancela.
    const timer = setTimeout(() => {
      setLoading(true)
      setError(null)
      getStatistics({
        categories: categories.size > 0 ? Array.from(categories) : undefined,
        statuses: statuses.size > 0 ? Array.from(statuses) : undefined,
        municipalityIds: isSuperAdmin && municipios.size > 0 ? Array.from(municipios) : undefined,
        granularity,
      })
        .then((data) => {
          if (!cancelled) setStats(data)
        })
        .catch((err) => {
          if (!cancelled) setError(getErrorMessage(err, 'No se han podido cargar las estadísticas.'))
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, statuses, municipios, granularity, isSuperAdmin])

  // Mismo patrón que handleExportPdf en IncidentDetailPage.tsx: pide el
  // blob ya generado por el backend y lo descarga en el navegador. Usa los
  // mismos filtros que el fetch de arriba (categorías/estados/municipios
  // activos) — el backend recalcula el rango de fechas según `granularity`.
  async function handleExportPdf() {
    setExportingPdf(true)
    setExportError(null)
    try {
      const blob = await exportStatisticsPdf({
        categories: categories.size > 0 ? Array.from(categories) : undefined,
        statuses: statuses.size > 0 ? Array.from(statuses) : undefined,
        municipalityIds: isSuperAdmin && municipios.size > 0 ? Array.from(municipios) : undefined,
        granularity,
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `estadisticas-${granularity.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setExportError(getErrorMessage(err, 'No se ha podido generar el PDF.'))
    } finally {
      setExportingPdf(false)
    }
  }

  // Municipios "cliente" (con al menos un admin activo), solo para el filtro
  // de SUPER_ADMIN — mismo endpoint que ya usa ClientMunicipalitiesPage.
  const [clientMunicipalityIds, setClientMunicipalityIds] = useState<string[]>([])
  useEffect(() => {
    if (!isSuperAdmin) return
    getClientMunicipalities()
      .then(setClientMunicipalityIds)
      .catch(() => {
        /* si falla, el filtro de municipio queda vacío pero el resto de la página funciona igual */
      })
  }, [isSuperAdmin])

  // Nombre de municipio a partir del código INE (caché compartida, ver
  // useMunicipalityNames). Cubre tanto las opciones del filtro de municipio
  // como los municipios que aparezcan en el ranking de operarios.
  const municipalityNames = useMunicipalityNames([
    ...clientMunicipalityIds,
    ...(stats?.operatorRanking.map((op) => op.municipalityId) ?? []),
    ...municipios,
  ])

  const activeFilterPills = useMemo(() => {
    const pills: Array<{ key: string; label: string; onRemove: () => void }> = []

    categories.forEach((c) =>
      pills.push({
        key: `cat-${c}`,
        label: CATEGORY_LABELS[c],
        onRemove: () => {
          const next = new Set(categories)
          next.delete(c)
          updateFilters({ categorias: next.size > 0 ? Array.from(next).join(',') : null })
        },
      }),
    )
    statuses.forEach((s) =>
      pills.push({
        key: `status-${s}`,
        label: STATUS_LABELS[s],
        onRemove: () => {
          const next = new Set(statuses)
          next.delete(s)
          updateFilters({ estados: next.size > 0 ? Array.from(next).join(',') : null })
        },
      }),
    )
    if (isSuperAdmin) {
      municipios.forEach((m) =>
        pills.push({
          key: `muni-${m}`,
          label: municipalityNames[m] ?? m,
          onRemove: () => {
            const next = new Set(municipios)
            next.delete(m)
            updateFilters({ municipios: next.size > 0 ? Array.from(next).join(',') : null })
          },
        }),
      )
    }
    return pills
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, statuses, municipios, municipalityNames, isSuperAdmin])

  return (
    <div className="statistics-page">
      <div className="page-header">
        <div>
          <h1>Resúmenes y estadísticas</h1>
          <p className="page-subtitle">
            {isSuperAdmin
              ? municipios.size === 0
                ? 'Todos los municipios'
                : `${municipios.size} municipio${municipios.size > 1 ? 's' : ''} seleccionado${municipios.size > 1 ? 's' : ''}`
              : 'Tu municipio'}
          </p>
        </div>
      </div>

      <div className="filters-row">
        {isSuperAdmin && (
          <MultiSelect
            summary={municipioSummary(municipios, municipalityNames)}
            options={clientMunicipalityIds.map((id) => ({ value: id, label: municipalityNames[id] ?? id }))}
            selected={municipios}
            allLabel="Todos los municipios"
            onChange={(next) => updateFilters({ municipios: next.size > 0 ? Array.from(next).join(',') : null })}
          />
        )}

        <MultiSelect
          summary={
            categories.size === 0
              ? 'Categoría: Todas'
              : categories.size === 1
                ? `Categoría: ${CATEGORY_LABELS[[...categories][0]]}`
                : `Categoría: ${categories.size} seleccionadas`
          }
          options={CATEGORY_OPTIONS.map(([value, label]) => ({ value, label }))}
          selected={categories}
          allLabel="Todas las categorías"
          onChange={(next) => updateFilters({ categorias: next.size > 0 ? Array.from(next).join(',') : null })}
        />

        <MultiSelect
          summary={
            statuses.size === 0
              ? 'Estado: Todos'
              : statuses.size === 1
                ? `Estado: ${STATUS_LABELS[[...statuses][0]]}`
                : `Estado: ${statuses.size} seleccionados`
          }
          options={STATUS_OPTIONS.map(([value, label]) => ({ value, label }))}
          selected={statuses}
          allLabel="Todos los estados"
          onChange={(next) => updateFilters({ estados: next.size > 0 ? Array.from(next).join(',') : null })}
        />

                <div className="period-tabs">
          {GRANULARITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={`period-tab${granularity === opt.value ? ' active' : ''}`}
              onClick={() => updateFilters({ granularidad: opt.value === 'QUARTERLY' ? null : opt.value })}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button className="btn btn-secondary" onClick={handleExportPdf} disabled={exportingPdf}>
          {exportingPdf ? 'Generando…' : 'Exportar PDF'}
        </button>
      </div>

      {activeFilterPills.length > 0 && (
        <ActiveFilters pills={activeFilterPills} onClearAll={clearAllFilters} />
      )}

      {exportError && <div className="form-error">{exportError}</div>}

      {loading && <p className="hint">Cargando estadísticas…</p>}
      {error && <div className="form-error">{error}</div>}

      {!loading && !error && stats && <StatisticsContent stats={stats} granularity={granularity} municipalityNames={municipalityNames} />}
    </div>
  )
}

function municipioSummary(selected: Set<string>, names: Record<string, string>): string {
  if (selected.size === 0) return 'Municipio: Todos'
  if (selected.size === 1) {
    const id = [...selected][0]
    return `Municipio: ${names[id] ?? id}`
  }
  return `Municipio: ${selected.size} seleccionados`
}
