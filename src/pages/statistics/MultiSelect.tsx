

/**
 * Desplegable de selección múltiple genérico — mismo patrón (y misma clase
 * CSS) que CategoryMultiSelect en IncidentsListPage.tsx, generalizado para
 * poder reutilizarlo también en estado y municipio.
 */
export function MultiSelect<T extends string>({
  summary,
  options,
  selected,
  allLabel,
  onChange,
}: {
  summary: string
  options: Array<{ value: T; label: string }>
  selected: Set<T>
  allLabel: string
  onChange: (next: Set<T>) => void
}) {
  function toggle(value: T, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(value)
    else next.delete(value)
    onChange(next)
  }

  return (
    <details className="multiselect">
      <summary className="multiselect-summary">{summary}</summary>
      <div className="multiselect-panel">
        <label className="multiselect-option">
          <input type="checkbox" checked={selected.size === 0} onChange={() => onChange(new Set())} />
          {allLabel}
        </label>
        {options.map((opt) => (
          <label key={opt.value} className="multiselect-option">
            <input
              type="checkbox"
              checked={selected.has(opt.value)}
              onChange={(e) => toggle(opt.value, e.target.checked)}
            />
            {opt.label}
          </label>
        ))}
      </div>
    </details>
  )
}
