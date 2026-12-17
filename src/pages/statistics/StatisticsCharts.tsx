import type { IncidentStatus } from '../../types/incident'
import type { CategoryCount, OperatorRanking, PeriodCount, StatusCount } from '../../types/statistics'
import { CATEGORY_LABELS, STATUS_LABELS } from '../../utils/labels'

const STATUS_ORDER: IncidentStatus[] = ['RESOLVED', 'IN_PROGRESS', 'OPEN']

const STATUS_COLORS: Record<IncidentStatus, string> = {
  RESOLVED: '#166534',
  IN_PROGRESS: '#1d4ed8',
  OPEN: '#b45309',
}

/** Barras horizontales — las 6 categorías más frecuentes, resto agrupado en una nota. */
export function CategoryBarChart({ data }: { data: CategoryCount[] }) {
  if (data.length === 0) {
    return <p className="hint">No hay incidencias con estos filtros.</p>
  }

  const top = data.slice(0, 6)
  const rest = data.slice(6)
  const max = top[0]?.count ?? 0
  const smallestShown = top[top.length - 1]?.count ?? 0

  return (
    <>
      {top.map((d) => (
        <div className="bar-row" key={d.category}>
          <span>{CATEGORY_LABELS[d.category]}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: max > 0 ? `${(d.count / max) * 100}%` : '0%' }} />
          </div>
          <span className="bar-count">{d.count}</span>
        </div>
      ))}
      {rest.length > 0 && (
        <p className="hint bar-chart-note">
          + {rest.length} categorías más con {smallestShown} incidencias o menos
        </p>
      )}
    </>
  )
}

/** Donut hecho a mano con círculos SVG apilados (stroke-dasharray/offset), sin librería. */
export function StatusDonutChart({
  data,
  total,
  resolvedPct,
}: {
  data: StatusCount[]
  total: number
  resolvedPct: number
}) {
  const countByStatus = Object.fromEntries(data.map((d) => [d.status, d.count])) as Partial<
    Record<IncidentStatus, number>
  >

  const radius = 60
  const circumference = 2 * Math.PI * radius
  let cumulative = 0

  return (
    <>
      <svg width="100%" height="160" viewBox="0 0 200 160">
        <g transform="translate(100,80)">
          <circle r={radius} fill="none" stroke="#e5e7eb" strokeWidth={24} />
          {total > 0 &&
            STATUS_ORDER.map((status) => {
              const count = countByStatus[status] ?? 0
              if (count === 0) return null
              const dash = (count / total) * circumference
              const offset = -cumulative
              cumulative += dash
              return (
                <circle
                  key={status}
                  r={radius}
                  fill="none"
                  stroke={STATUS_COLORS[status]}
                  strokeWidth={24}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  transform="rotate(-90)"
                />
              )
            })}
          <text textAnchor="middle" dy="-4" fontSize={20} fontWeight={700} fill="#1a1a1a">
            {resolvedPct}%
          </text>
          <text textAnchor="middle" dy={14} fontSize={10} fill="rgba(26,26,26,0.6)">
            resueltas
          </text>
        </g>
      </svg>
      <div className="status-legend">
        {STATUS_ORDER.map((status) => (
          <span key={status}>
            <i className="dot" style={{ background: STATUS_COLORS[status] }} />
            {STATUS_LABELS[status]} ({countByStatus[status] ?? 0})
          </span>
        ))}
      </div>
    </>
  )
}

/** Barras verticales SVG — una por cubo de periodo, ancho dinámico según cuántos haya. */
export function PeriodBarChart({ data }: { data: PeriodCount[] }) {
  if (data.length === 0) {
    return <p className="hint">No hay incidencias resueltas en este periodo con estos filtros.</p>
  }

  const height = 180
  const axisY = 150
  const chartTop = 20
  const barWidth = 46
  const width = Math.max(480, 60 + data.length * 70)
  const gap = (width - 60) / data.length
  const max = Math.max(...data.map((d) => d.count), 1)

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="line-chart-wrap">
      <line x1={30} y1={axisY} x2={width - 10} y2={axisY} stroke="#d6d6d6" strokeWidth={1} />
      {data.map((d, i) => {
        const barHeight = (d.count / max) * (axisY - chartTop)
        const x = 45 + i * gap
        const y = axisY - barHeight
        return (
          <g key={d.periodStart}>
            <rect x={x} y={y} width={barWidth} height={barHeight} rx={3} fill="#4b6fff" />
            <text x={x + barWidth / 2} y={y - 6} fontSize={11} fill="#1a1a1a" fontWeight={600} textAnchor="middle">
              {d.count}
            </text>
            <text x={x + barWidth / 2} y={axisY + 16} fontSize={11} fill="rgba(26,26,26,0.6)" textAnchor="middle">
              {d.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function OperatorRankingTable({
  data,
  municipalityNames,
}: {
  data: OperatorRanking[]
  municipalityNames: Record<string, string>
}) {
  if (data.length === 0) {
    return <p className="hint">No hay incidencias resueltas por operarios con estos filtros.</p>
  }

  return (
    <table className="table">
      <thead>
        <tr>
          <th></th>
          <th>Operario</th>
          <th>Municipio</th>
          <th>Resueltas</th>
        </tr>
      </thead>
      <tbody>
        {data.map((op, i) => (
          <tr key={op.operatorId}>
            <td>
              <span className={`rank-badge${i === 0 ? ' gold' : ''}`}>{i + 1}</span>
            </td>
            <td>{op.operatorName}</td>
            <td>{op.municipalityId ? (municipalityNames[op.municipalityId] ?? op.municipalityId) : '—'}</td>
            <td>
              <strong>{op.resolvedCount}</strong>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
