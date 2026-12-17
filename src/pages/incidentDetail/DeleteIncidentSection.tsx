import { Modal } from '../../components/Modal'

/**
 * Zona de peligro del detalle: el botón de eliminar y su diálogo de
 * confirmación. Sin estado: la página decide cuándo se abre y qué pasa.
 */
export function DeleteIncidentSection({
  title,
  error,
  deleting,
  confirming,
  onAskConfirm,
  onCancel,
  onConfirm,
}: {
  title: string
  error: string | null
  deleting: boolean
  confirming: boolean
  onAskConfirm: () => void
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <section className="danger-zone">
      <h2>Eliminar incidencia</h2>
      <p className="hint">
        Esta acción no se puede deshacer: la incidencia y sus fotos se eliminarán
        permanentemente.
      </p>
      {error && <div className="form-error">{error}</div>}
      <div className="row-actions">
        <button
          className="btn-link-danger"
          onClick={onAskConfirm}
          disabled={deleting}
        >
          Eliminar incidencia
        </button>
      </div>

      {confirming && (
        <Modal
          title="Eliminar incidencia"
          onClose={() => !deleting && onCancel()}
          actions={
            <>
              <button
                className="btn btn-secondary"
                onClick={onCancel}
                disabled={deleting}
              >
                Cancelar
              </button>
              <button className="btn btn-danger" onClick={onConfirm} disabled={deleting}>
                {deleting ? 'Eliminando…' : 'Eliminar definitivamente'}
              </button>
            </>
          }
        >
          <p>
            Vas a eliminar <strong>{title}</strong> de forma permanente. Esta
            acción no se puede deshacer.
          </p>
        </Modal>
      )}
    </section>
  )
}
