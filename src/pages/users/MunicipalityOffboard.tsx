import { useEffect, useState } from 'react'
import { deleteMunicipalityUsers } from '../../api/admin'
import { getProvinces, searchMunicipalities } from '../../api/municipalities'
import { Modal } from '../../components/Modal'
import type { Municipality, Province } from '../../types/municipality'

/**
 * Zona de peligro visible solo para SUPER_ADMIN: baja completa de un
 * municipio (todos sus operarios y administradores de golpe), pensada para
 * cuando un ayuntamiento se da de baja del servicio
 */
export function MunicipalityOffboardPanel({ onDone }: { onDone: () => void }) {
  const [provinces, setProvinces] = useState<Province[]>([])
  const [provinceCode, setProvinceCode] = useState('')
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Municipality[]>([])
  const [selected, setSelected] = useState<Municipality | null>(null)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    getProvinces()
      .then(setProvinces)
      .catch(() => setProvinces([]))
  }, [])

  useEffect(() => {
    if (!provinceCode || query.trim().length < 2) {
      setSuggestions([])
      return
    }
    let cancelled = false
    setSearching(true)
    searchMunicipalities(provinceCode, query.trim())
      .then((res) => {
        if (!cancelled) setSuggestions(res)
      })
      .catch(() => {
        if (!cancelled) setSuggestions([])
      })
      .finally(() => {
        if (!cancelled) setSearching(false)
      })
    return () => {
      cancelled = true
    }
  }, [provinceCode, query])

  return (
    <div className="danger-zone">
      <h2>Dar de baja un municipio</h2>
      <p className="hint">
        Elimina de golpe a todos los operarios y administradores municipales de un ayuntamiento
        (por ejemplo, cuando deja de usar el servicio) junto con sus invitaciones pendientes. Las
        incidencias y los ciudadanos no se ven afectados. Esta acción no se puede deshacer.
      </p>

      <div className="filters-bar">
        <select
          className="select"
          value={provinceCode}
          onChange={(e) => {
            setProvinceCode(e.target.value)
            setQuery('')
            setSelected(null)
            setSuggestions([])
          }}
        >
          <option value="">Provincia…</option>
          {provinces.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </select>

        <input
          className="input"
          placeholder="Nombre del municipio…"
          value={query}
          disabled={!provinceCode}
          onChange={(e) => {
            setQuery(e.target.value)
            setSelected(null)
          }}
        />
      </div>

      {searching && <p className="hint">Buscando…</p>}

      {!selected && suggestions.length > 0 && (
        <ul className="suggestion-list">
          {suggestions.map((m) => (
            <li key={m.ineCode}>
              <button className="btn-link" onClick={() => setSelected(m)}>
                {m.nombre} ({m.ineCode})
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <>
          <p>
            Municipio seleccionado: <strong>{selected.nombre}</strong> (INE {selected.ineCode})
          </p>
          <ConfirmOffboardButton municipality={selected} onDone={onDone} onCancel={() => setSelected(null)} />
        </>
      )}
    </div>
  )
}

function ConfirmOffboardButton({
  municipality,
  onDone,
  onCancel,
}: {
  municipality: Municipality
  onDone: () => void
  onCancel: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="row-actions">
        <button className="btn btn-danger" onClick={() => setOpen(true)}>
          Dar de baja este municipio
        </button>
        <button className="btn btn-secondary" onClick={onCancel}>
          Elegir otro
        </button>
      </div>
      {open && (
        <MunicipalityOffboardConfirmModal
          ine={municipality.ineCode}
          municipalityName={municipality.nombre}
          onClose={() => setOpen(false)}
          onDone={() => {
            setOpen(false)
            onDone()
          }}
        />
      )}
    </>
  )
}

/**
 * Confirmación final: hay que volver a escribir el código INE (el backend
 * exige que `confirmIne` coincida exactamente con el de la URL) antes de
 * poder pulsar el botón de confirmar.
 */
export function MunicipalityOffboardConfirmModal({
  ine,
  municipalityName,
  onClose,
  onDone,
}: {
  ine: string
  municipalityName?: string
  onClose: () => void
  onDone: () => void
}) {
  const [typedIne, setTypedIne] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultCount, setResultCount] = useState<string | null>(null)

  async function handleConfirm() {
    setSubmitting(true)
    setError(null)
    try {
      const resp = await deleteMunicipalityUsers(ine, typedIne.trim())
      setResultCount(resp.deletedUsers ?? '0')
    } catch {
      setError('No se ha podido completar la baja. Revisa que el código INE sea correcto.')
    } finally {
      setSubmitting(false)
    }
  }

  if (resultCount !== null) {
    return (
      <Modal
        title="Municipio dado de baja"
        onClose={() => {
          onDone()
        }}
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              onDone()
            }}
          >
            Entendido
          </button>
        }
      >
        <p>
          Municipio {ine} dado de baja: {resultCount} usuario(s) eliminados.
        </p>
      </Modal>
    )
  }

  return (
    <Modal
      title="Dar de baja municipio"
      onClose={() => !submitting && onClose()}
      actions={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </button>
          <button
            className="btn btn-danger"
            onClick={handleConfirm}
            disabled={submitting || typedIne.trim() !== ine}
          >
            {submitting ? 'Eliminando…' : 'Confirmar baja'}
          </button>
        </>
      }
    >
      <p>
        Se eliminarán TODOS los administradores y operarios de{' '}
        {municipalityName ? (
          <>
            <strong>{municipalityName}</strong> (INE {ine})
          </>
        ) : (
          <>el municipio con código INE {ine}</>
        )}
        , junto con sus invitaciones pendientes. Esta acción no se puede deshacer.
      </p>
      <label className="field">
        <span>Para confirmar, escribe de nuevo el código INE ({ine})</span>
        <input value={typedIne} onChange={(e) => setTypedIne(e.target.value)} autoFocus />
      </label>
      {error && <div className="form-error">{error}</div>}
    </Modal>
  )
}
