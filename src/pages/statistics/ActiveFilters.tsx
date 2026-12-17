export interface FilterPill {
  key: string
  label: string
  onRemove: () => void
}

/** Fila de filtros activos, cada uno con su botón para quitarlo. */
export function ActiveFilters({ pills, onClearAll }: { pills: FilterPill[]; onClearAll: () => void }) {
  return (
    <div className="active-filters">
      <span className="hint">Filtros activos:</span>
      {pills.map((p) => (
        <span key={p.key} className="filter-pill">
          {p.label}
          <button
            type="button"
            className="filter-pill-remove"
            onClick={p.onRemove}
            aria-label={`Quitar filtro ${p.label}`}
          >
            ✕
          </button>
        </span>
      ))}
      <button className="btn-link" onClick={onClearAll}>
        Limpiar todo
      </button>
    </div>
  )
}
