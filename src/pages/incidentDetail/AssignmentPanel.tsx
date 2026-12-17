import { useEffect, useState } from 'react'
import { listUsers } from '../../api/admin'
import { assignIncident, setIncidentResolved, unassignIncident } from '../../api/incidents'
import { Modal } from '../../components/Modal'
import type { Incident } from '../../types/incident'
import type { User } from '../../types/user'
import { getErrorMessage } from '../../api/errors'

/**
 * Asignar/reasignar/quitar operario mientras la incidencia sigue abierta o
 * en resolución. Al asignar, pasa a "En resolución" (backend); al quitar
 * la asignación, vuelve a "Abierta".
 *
 * Una vez RESUELTA, esta misma tarjeta cambia de función: ya no se puede
 * tocar la asignación, pero un MUNICIPAL_ADMIN/SUPER_ADMIN puede reabrirla
 * (p. ej. si el operario que la resolvió ya no está disponible y hace
 * falta revisarla de nuevo). El backend decide el estado destino según si
 * la incidencia conserva operario asignado: con operario -> "En
 * resolución" (sigue en su cola); sin operario -> "Abierta". Mismo
 * criterio que ya usa la app Android (IncidentDetailScreen.kt).
 */
export function AssignmentPanel({
  incident,
  onChanged,
}: {
  incident: Incident
  onChanged: (updated: Incident) => void
}) {
  const [operators, setOperators] = useState<User[]>([])
  const [loadingOperators, setLoadingOperators] = useState(true)
  const [selected, setSelected] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmUnassign, setConfirmUnassign] = useState(false)
  const [confirmReopen, setConfirmReopen] = useState(false)
  const [reopening, setReopening] = useState(false)
  const [reopenError, setReopenError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoadingOperators(true)
    listUsers(incident.municipalityId ?? undefined)
      .then((users) => {
        if (!cancelled) setOperators(users.filter((u) => u.role === 'OPERATOR' && u.active))
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'No se han podido cargar los operarios de este municipio.'))
      })
      .finally(() => {
        if (!cancelled) setLoadingOperators(false)
      })
    return () => {
      cancelled = true
    }
  }, [incident.municipalityId])

  async function handleAssign() {
    if (!selected) return
    setSaving(true)
    setError(null)
    try {
      const updated = await assignIncident(incident.id, selected)
      onChanged(updated)
      setSelected('')
    } catch (err) {
      setError(getErrorMessage(err, 'No se ha podido asignar la incidencia.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleUnassign() {
    setSaving(true)
    setError(null)
    try {
      const updated = await unassignIncident(incident.id)
      onChanged(updated)
      setConfirmUnassign(false)
    } catch (err) {
      setError(getErrorMessage(err, 'No se ha podido quitar la asignación.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleReopen() {
    setReopening(true)
    setReopenError(null)
    try {
      const updated = await setIncidentResolved(incident.id, { resolved: false })
      onChanged(updated)
      setConfirmReopen(false)
    } catch (err) {
      setReopenError(getErrorMessage(err, 'No se ha podido reabrir la incidencia.'))
    } finally {
      setReopening(false)
    }
  }

  if (incident.status === 'RESOLVED') {
    return (
      <section className="card">
        <h2>Asignación de trabajo</h2>
        <p className="hint">
          Esta incidencia está resuelta
          {incident.assignedToName ? (
            <>
              {' '}
              — la resolvió <strong>{incident.assignedToName}</strong>
            </>
          ) : null}
          . No se puede reasignar mientras siga resuelta.
        </p>

        {reopenError && <div className="form-error">{reopenError}</div>}

        <div className="row-actions">
          <button className="btn-link" onClick={() => setConfirmReopen(true)}>
            Reabrir incidencia
          </button>
        </div>

        {confirmReopen && (
          <Modal
            title="Reabrir incidencia"
            onClose={() => !reopening && setConfirmReopen(false)}
            actions={
              <>
                <button
                  className="btn btn-secondary"
                  onClick={() => setConfirmReopen(false)}
                  disabled={reopening}
                >
                  Cancelar
                </button>
                <button className="btn btn-primary" onClick={handleReopen} disabled={reopening}>
                  {reopening ? 'Reabriendo…' : 'Reabrir'}
                </button>
              </>
            }
          >
            <p>
              La incidencia volverá a estado{' '}
              {incident.assignedTo ? (
                <>
                  <strong>En resolución</strong>, con el mismo operario asignado
                </>
              ) : (
                <strong>Abierta</strong>
              )}
              . Se perderán la foto y la nota de resolución.
            </p>
          </Modal>
        )}
      </section>
    )
  }

  const availableOperators = operators.filter((op) => op.id !== incident.assignedTo)

  return (
    <section className="card">
      <h2>Asignación de trabajo</h2>
      {error && <div className="form-error">{error}</div>}

      {incident.assignedTo ? (
        <>
          <p>
            Asignada a <strong>{incident.assignedToName ?? incident.assignedTo}</strong>.
          </p>
          <div className="row-actions">
            <button
              className="btn-link-danger"
              onClick={() => setConfirmUnassign(true)}
              disabled={saving}
            >
              Quitar asignación
            </button>
          </div>
        </>
      ) : (
        <p className="hint">Todavía no tiene operario asignado.</p>
      )}

      {loadingOperators ? (
        <p className="hint">Cargando operarios…</p>
      ) : operators.length === 0 ? (
        <p className="hint">No hay operarios activos en este municipio.</p>
      ) : (
        <div className="inline-form">
          <label className="field">
            <span>{incident.assignedTo ? 'Reasignar a' : 'Asignar a'}</span>
            <select
              className="select"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">Selecciona un operario…</option>
              {availableOperators.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary" onClick={handleAssign} disabled={!selected || saving}>
            {saving ? 'Guardando…' : incident.assignedTo ? 'Reasignar' : 'Asignar'}
          </button>
        </div>
      )}

      {confirmUnassign && (
        <Modal
          title="Quitar asignación"
          onClose={() => !saving && setConfirmUnassign(false)}
          actions={
            <>
              <button
                className="btn btn-secondary"
                onClick={() => setConfirmUnassign(false)}
                disabled={saving}
              >
                Cancelar
              </button>
              <button className="btn btn-danger" onClick={handleUnassign} disabled={saving}>
                {saving ? 'Quitando…' : 'Quitar asignación'}
              </button>
            </>
          }
        >
          <p>
            La incidencia volverá a estado <strong>Abierta</strong> y dejará de estar asignada a{' '}
            {incident.assignedToName ?? 'este operario'}.
          </p>
        </Modal>
      )}
    </section>
  )
}
