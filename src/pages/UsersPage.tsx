import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { UsersTable } from './users/UsersTable'
import { MunicipalityOffboardPanel } from './users/MunicipalityOffboard'
import { InvitationsPanel } from './users/InvitationsPanel'

type Tab = 'users' | 'invitations'

export function UsersPage() {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const [tab, setTab] = useState<Tab>('users')
  // Se incrementa para forzar la recarga del listado de usuarios desde
  // cualquier acción que lo afecte (borrado individual o baja de municipio).
  const [refreshToken, setRefreshToken] = useState(0)
  const bumpRefresh = () => setRefreshToken((v) => v + 1)

  return (
    <div className="users-page">
      <div className="page-header">
        <h1>Usuarios</h1>
      </div>

      <div className="tabs">
        <button
          className={`tab${tab === 'users' ? ' tab-active' : ''}`}
          onClick={() => setTab('users')}
        >
          Operarios y administradores
        </button>
        <button
          className={`tab${tab === 'invitations' ? ' tab-active' : ''}`}
          onClick={() => setTab('invitations')}
        >
          Invitaciones
        </button>
      </div>

      {tab === 'users' ? (
        <>
          <UsersTable refreshToken={refreshToken} onChanged={bumpRefresh} />
          {isSuperAdmin && <MunicipalityOffboardPanel onDone={bumpRefresh} />}
        </>
      ) : (
        <InvitationsPanel isSuperAdmin={isSuperAdmin} />
      )}
    </div>
  )
}
