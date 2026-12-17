import type { StatsGranularity, Statistics } from '../../types/statistics'
import { CategoryBarChart, StatusDonutChart, PeriodBarChart, OperatorRankingTable } from './StatisticsCharts'
import { GRANULARITY_OPTIONS } from './granularity'

export function StatisticsContent({
  stats,
  granularity,
  municipalityNames,
}: {
  stats: Statistics
  granularity: StatsGranularity
  municipalityNames: Record<string, string>
}) {
  const granularityLabel = GRANULARITY_OPTIONS.find((g) => g.value === granularity)?.label ?? ''
  const resolvedPct = stats.totalCount > 0 ? Math.round((stats.resolvedCount / stats.totalCount) * 100) : 0

  return (
    <>
      <div className="kpi-row">
        <div className="card kpi-card">
          <div className="kpi-label">Incidencias totales</div>
          <div className="kpi-value">{stats.totalCount.toLocaleString('es-ES')}</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Resueltas</div>
          <div className="kpi-value">{stats.resolvedCount.toLocaleString('es-ES')}</div>
          <div className="kpi-sub">{resolvedPct}% del total</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Tiempo medio de resolución</div>
          <div className="kpi-value">
            {stats.avgResolutionDays != null ? stats.avgResolutionDays.toFixed(1).replace('.', ',') : '—'}{' '}
            <span className="kpi-unit">días</span>
          </div>
          <div className="kpi-sub kpi-sub-muted">desde que se crean</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Abiertas / en resolución</div>
          <div className="kpi-value">{(stats.openCount + stats.inProgressCount).toLocaleString('es-ES')}</div>
          <div className="kpi-sub kpi-sub-open">
            {stats.openCount} abiertas · {stats.inProgressCount} en resolución
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <section className="card">
          <h2>Incidencias por categoría</h2>
          <p className="hint">Total histórico según los filtros aplicados, de más a menos frecuente</p>
          <CategoryBarChart data={stats.byCategory} />
        </section>

        <section className="card">
          <h2>Incidencias por estado</h2>
          <p className="hint">Distribución con los filtros aplicados</p>
          <StatusDonutChart data={stats.byStatus} total={stats.totalCount} resolvedPct={resolvedPct} />
        </section>
      </div>

      <div className="stats-grid">
        <section className="card">
          <h2>Incidencias resueltas por periodo</h2>
          <p className="hint">
            {granularityLabel} · últimos {stats.resolvedByPeriod.length || 0} periodos
          </p>
          <PeriodBarChart data={stats.resolvedByPeriod} />
        </section>

        <section className="card">
          <h2>Operarios que más resuelven</h2>
          <p className="hint">Con los filtros aplicados</p>
          <OperatorRankingTable data={stats.operatorRanking} municipalityNames={municipalityNames} />
        </section>
      </div>
    </>
  )
}
