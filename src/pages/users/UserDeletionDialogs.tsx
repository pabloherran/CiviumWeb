import { Modal } from '../../components/Modal'
import type { User } from '../../types/user'

/**
 * Diálogos del borrado de un usuario, sin estado: la tabla (UsersTable)
 * decide cuándo se abren y qué hace cada botón.
 */

export function DeleteUserDialog({
  user,
  deleting,
  onCancel,
  onConfirm,
}: {
  user: User
  deleting: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Modal
      title="Eliminar usuario"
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
            {deleting ? 'Eliminando…' : 'Eliminar'}
          </button>
        </>
      }
    >
      <p>
        Vas a eliminar a <strong>{user.name}</strong> ({user.email}). Perderá
        el acceso inmediatamente y esta acción no se puede deshacer. Sus incidencias se
        conservarán en el histórico.
      </p>
    </Modal>
  )
}

/** Tras borrar al último administrador de un municipio, ofrece darlo de baja. */
export function LastAdminDialog({
  municipalityId,
  orphanOperators,
  onDismiss,
  onOffboard,
}: {
  municipalityId: string
  orphanOperators: number
  onDismiss: () => void
  onOffboard: () => void
}) {
  return (
    <Modal
      title="Último administrador eliminado"
      onClose={onDismiss}
      actions={
        <>
          <button className="btn btn-secondary" onClick={onDismiss}>
            Ahora no
          </button>
          <button
            className="btn btn-danger"
            onClick={onOffboard}
          >
            Dar de baja el municipio
          </button>
        </>
      }
    >
      <p>
        Era el último administrador del municipio <strong>{municipalityId}</strong>.
        Quedan {orphanOperators} operario(s) sin gestión. ¿Quieres dar de baja el
        municipio completo?
      </p>
    </Modal>
  )
}

/** Tras borrar a un operario que tenía incidencias en resolución. */
export function OrphanedIncidentsDialog({ count, onDismiss }: { count: number; onDismiss: () => void }) {
  return (
    <Modal
      title="Incidencias sin operario"
      onClose={onDismiss}
      actions={
        <button className="btn btn-primary" onClick={onDismiss}>
          Entendido
        </button>
      }
    >
      <p>
        El operario tenía <strong>{count}</strong> incidencia(s) en resolución. Se
        conservan tal cual, pero han quedado sin nadie asignado: revísalas y reasígnalas cuanto
        antes.
      </p>
    </Modal>
  )
}
