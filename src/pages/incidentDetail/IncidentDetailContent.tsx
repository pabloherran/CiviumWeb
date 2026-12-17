import { Link } from 'react-router-dom'
import { AuthenticatedImage } from '../../components/AuthenticatedImage'
import type { Incident } from '../../types/incident'
import { CATEGORY_LABELS, formatDate } from '../../utils/labels'

/**
 * Piezas sin estado del detalle de una incidencia. La página
 * (IncidentDetailPage) guarda el estado y decide qué se muestra.
 */

/** Reporte del ciudadano y, si la hay, la resolución, cada uno con su foto. */
export function IncidentPhotos({ incident }: { incident: Incident }) {
  return (
    <div
      className={
        incident.resolutionNote ? 'detail-photos' : 'detail-photos detail-photos--single'
      }
    >
      <section className="card photo-card">
        <h2>Reporte del ciudadano</h2>
        {incident.reportPhotoUrl && (
          <AuthenticatedImage
            className="detail-photo"
            src={incident.reportPhotoUrl}
            alt="Foto del reporte"
          />
        )}
        <p className="detail-description">{incident.description}</p>
      </section>

      {incident.resolutionNote && (
        <section className="card photo-card resolution-card">
          <h2>✓ Resolución</h2>
          {incident.resolutionPhotoUrl && (
            <AuthenticatedImage
              className="detail-photo"
              src={incident.resolutionPhotoUrl}
              alt="Foto de resolución"
            />
          )}
          <p className="detail-description">{incident.resolutionNote}</p>
        </section>
      )}
    </div>
  )
}

export function IncidentDetailCard({ incident }: { incident: Incident }) {
  return (
    <section className="card detail-card">
      <h2>Detalle</h2>
      <dl className="definition-list">
        <dt>Categoría</dt>
        <dd>{CATEGORY_LABELS[incident.category]}</dd>
        <dt>Municipio</dt>
        <dd>{incident.municipalityId ?? '—'}</dd>
        <dt>Creada</dt>
        <dd>{formatDate(incident.createdAt)}</dd>
        <dt>Creada por</dt>
        <dd>{incident.createdBy}</dd>
        {incident.assignedToName && (
          <>
            <dt>Asignada a</dt>
            <dd>{incident.assignedToName}</dd>
          </>
        )}
        {incident.resolvedBy && (
          <>
            <dt>Resuelta por</dt>
            <dd>{incident.resolvedBy}</dd>
          </>
        )}
      </dl>
    </section>
  )
}

export function IncidentLocationCard({ incident }: { incident: Incident }) {
  return (
    <section className="card">
      <h2>Ubicación</h2>
      <p className="hint">
        {incident.address?.trim()
          ? incident.address
          : `${incident.latitude?.toFixed(5)}, ${incident.longitude?.toFixed(5)}`}
      </p>
      <Link className="btn-link" to={`/mapa?incidentId=${incident.id}`}>
        Ver en el mapa →
      </Link>
    </section>
  )
}

/** Descarga del expediente en PDF, solo para incidencias resueltas. */
export function ExportPdfCard({
  error,
  exporting,
  onExport,
}: {
  error: string | null
  exporting: boolean
  onExport: () => void
}) {
  return (
    <section className="card">
      <h2>Expediente</h2>
      <p className="hint">Genera el mismo PDF que la app Android para archivar o imprimir.</p>
      {error && <div className="form-error">{error}</div>}
      <button className="btn btn-secondary" onClick={onExport} disabled={exporting}>
        {exporting ? 'Generando…' : 'Exportar expediente (PDF)'}
      </button>
    </section>
  )
}
