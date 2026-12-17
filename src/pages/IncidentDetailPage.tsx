import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { deleteIncident, downloadIncidentPdf, getIncidentById } from '../api/incidents'
import { StatusBadge } from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import type { Incident } from '../types/incident'
import { getErrorMessage } from '../api/errors'
import { AssignmentPanel } from './incidentDetail/AssignmentPanel'
import { DeleteIncidentSection } from './incidentDetail/DeleteIncidentSection'
import {
  ExportPdfCard,
  IncidentDetailCard,
  IncidentLocationCard,
  IncidentPhotos,
} from './incidentDetail/IncidentDetailContent'

/**
 * Detalle de incidencia: SOLO lectura para MUNICIPAL_ADMIN/SUPER_ADMIN, los
 * únicos roles que acceden al portal, salvo estas acciones sobre el
 * estado: asignar/reasignar/quitar operario, reabrir una incidencia ya
 * resuelta, y eliminarla (SUPER_ADMIN en cualquier estado; MUNICIPAL_ADMIN
 * solo si está resuelta — el backend es quien impone esta regla, aquí solo
 * se oculta el botón cuando no aplica). No se ofrece resolver: eso sigue
 * siendo cosa del operario sobre el terreno, en la app Android.
 *
 * Layout: columna izquierda fija (sticky) con todo lo administrativo —
 * estado, detalle, ubicación, gestión y zona de peligro, de lo más seguro
 * a lo más irreversible — y columna derecha con el reporte del ciudadano y
 * la resolución, cada uno en su propia tarjeta con su foto. Las fotos las
 * hace un móvil en vertical (3:4, 9:16, 9:21... según el modelo), así que
 * ninguna tarjeta fuerza una proporción: la imagen conserva su alto
 * natural (ver `.detail-photo` en index.css).
 */
export function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [incident, setIncident] = useState<Incident | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  // Al pasar de una incidencia a otra, la respuesta de la anterior se
  // descarta aunque llegue después (bandera `cancelled`, como en el listado).
  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setError(null)
    getIncidentById(id)
      .then((data) => {
        if (!cancelled) setIncident(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'No se ha podido cargar la incidencia.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) return <p className="hint">Cargando incidencia…</p>
  if (error && !incident) return <div className="form-error">{error}</div>
  if (!incident) return null

  // MUNICIPAL_ADMIN ya no puede eliminar incidencias individualmente: el
  // borrado de resueltas pasa solo por la purga anual (menú "Purga anual",
  // visible únicamente para SUPER_ADMIN).
  const canDelete =
    user?.role === 'SUPER_ADMIN' 

  async function handleDelete() {
    if (!incident) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteIncident(incident.id)
      // Volver atrás (mismo patrón que el botón "← Volver" de esta pantalla)
      // en vez de navegar a "/incidencias" a secas: como el listado guarda
      // sus filtros en la URL, esto te devuelve exactamente a la pestaña de
      // estado y al filtro de INE/categorías que tenías antes de entrar.
      navigate(-1)
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'No se ha podido eliminar la incidencia.'))
      setDeleting(false)
    }
  }

  // Mismo endpoint que usa Android para "Exportar expediente (PDF)": pide
  // el binario ya generado por el backend y lo descarga en el navegador.
  async function handleExportPdf() {
    if (!incident) return
    setExportingPdf(true)
    setExportError(null)
    try {
      const blob = await downloadIncidentPdf(incident.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `expediente-${incident.id.slice(0, 8)}.pdf`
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

  return (
    <div className="incident-detail">
      <button className="btn-link" onClick={() => navigate(-1)}>
        ← Volver
      </button>

      <div className="page-header">
        <h1>{incident.title}</h1>
      </div>

      <div className="detail-layout">
        <IncidentPhotos incident={incident} />

        <aside className="detail-sidebar">
          <section className="card status-card">
            <StatusBadge status={incident.status} />
          </section>

          <IncidentDetailCard incident={incident} />

          {(incident.latitude != null && incident.longitude != null) && (
            <IncidentLocationCard incident={incident} />
          )}

          <AssignmentPanel incident={incident} onChanged={setIncident} />

          {incident.status === 'RESOLVED' && (
            <ExportPdfCard error={exportError} exporting={exportingPdf} onExport={handleExportPdf} />
          )}

          {canDelete && (
            <DeleteIncidentSection
              title={incident.title}
              error={deleteError}
              deleting={deleting}
              confirming={confirmDelete}
              onAskConfirm={() => setConfirmDelete(true)}
              onCancel={() => setConfirmDelete(false)}
              onConfirm={handleDelete}
            />
          )}
        </aside>
      </div>
    </div>
  )
}
