import { useEffect, useState } from 'react'
import { deleteUser, listUsers, setUserActive } from '../../api/admin'
import { useLatestRequest } from '../../hooks/useLatestRequest'
import { useMunicipalityNames } from '../../hooks/useMunicipalityNames'
import { useAuth } from '../../context/AuthContext'
import type { User } from '../../types/user'
import { ROLE_LABELS } from '../../utils/labels'
import { getErrorMessage } from '../../api/errors'
import { MunicipalityOffboardConfirmModal } from './MunicipalityOffboard'
import { DeleteUserDialog, LastAdminDialog, OrphanedIncidentsDialog } from './UserDeletionDialogs'

export function UsersTable({
  refreshToken,
  onChanged,
}: {
  refreshToken: number
  onChanged: () => void
}) {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [userToDelete, setUserToDelete] = useState<User | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [lastAdminInfo, setLastAdminInfo] = useState<{
    municipalityId: string
    orphanOperators: number
  } | null>(null)
  const [orphanedIncidents, setOrphanedIncidents] = useState<number | null>(null)
  const [offboardIne, setOffboardIne] = useState<string | null>(null)

  const startUsersRequest = useLatestRequest()

  function reload() {
    const isCurrent = startUsersRequest()
    setLoading(true)
    listUsers()
      .then((data) => {
        if (isCurrent()) setUsers(data)
      })
      .catch((err) => {
        if (isCurrent()) setError(getErrorMessage(err, 'No se han podido cargar los usuarios.'))
      })
      .finally(() => {
        if (isCurrent()) setLoading(false)
      })
  }

  useEffect(reload, [refreshToken, startUsersRequest])

  // Nombre de municipio a partir del código INE (caché compartida, ver useMunicipalityNames).
  const municipalityNames = useMunicipalityNames(users.map((u) => u.municipalityId))

  async function toggleActive(target: User) {
    try {
      await setUserActive(target.id, !target.active)
      reload()
    } catch (err) {
      setError(getErrorMessage(err, 'No se ha podido actualizar el estado del usuario.'))
    }
  }

  async function confirmDelete() {
    if (!userToDelete) return
    setDeleting(true)
    setError(null)
    try {
      const resp = await deleteUser(userToDelete.id)
      setUserToDelete(null)
      reload()
      const orphans = resp.orphanOperators ?? 0
      if (resp.remainingAdmins === 0 && orphans > 0 && resp.municipalityId) {
        setLastAdminInfo({ municipalityId: resp.municipalityId, orphanOperators: orphans })
      }
      if (resp.orphanedIncidents && resp.orphanedIncidents > 0) {
        setOrphanedIncidents(resp.orphanedIncidents)
      }
    } catch (err) {
      setError(getErrorMessage(err, 'No se ha podido eliminar el usuario.'))
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <p className="hint">Cargando usuarios…</p>

  return (
    <>
      {error && <div className="form-error">{error}</div>}

      <table className="table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Email</th>
            <th>Rol</th>
            <th>Código INE</th>
            <th>Municipio</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{ROLE_LABELS[u.role]}</td>
              <td>{u.municipalityId ?? '—'}</td>
              <td>{u.municipalityId ? (municipalityNames[u.municipalityId] ?? '…') : '—'}</td>
              <td>
                <span className={`badge ${u.active ? 'badge-active' : 'badge-inactive'}`}>
                  {u.active ? 'Activo' : 'Inactivo'}
                </span>
              </td>
              <td>
                <div className="row-actions">
                  <button className="btn-link" onClick={() => toggleActive(u)}>
                    {u.active ? 'Desactivar' : 'Activar'}
                  </button>
                  {u.id !== currentUser?.id && (
                    <button className="btn-link-danger" onClick={() => setUserToDelete(u)}>
                      Eliminar
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td colSpan={7} className="table-empty">
                Todavía no hay operarios ni administradores dados de alta.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {userToDelete && (
        <DeleteUserDialog
          user={userToDelete}
          deleting={deleting}
          onCancel={() => setUserToDelete(null)}
          onConfirm={confirmDelete}
        />
      )}

      {lastAdminInfo && (
        <LastAdminDialog
          municipalityId={lastAdminInfo.municipalityId}
          orphanOperators={lastAdminInfo.orphanOperators}
          onDismiss={() => setLastAdminInfo(null)}
          onOffboard={() => {
            setOffboardIne(lastAdminInfo.municipalityId)
            setLastAdminInfo(null)
          }}
        />
      )}

      {orphanedIncidents !== null && (
        <OrphanedIncidentsDialog count={orphanedIncidents} onDismiss={() => setOrphanedIncidents(null)} />
      )}

      {offboardIne && (
        <MunicipalityOffboardConfirmModal
          ine={offboardIne}
          onClose={() => setOffboardIne(null)}
          onDone={() => {
            setOffboardIne(null)
            onChanged()
          }}
        />
      )}
    </>
  )
}
