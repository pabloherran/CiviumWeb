import { type FormEvent, useEffect, useState } from 'react'
import { createInvitation, deleteInvitation, listInvitations } from '../../api/admin'
import { useLatestRequest } from '../../hooks/useLatestRequest'
import type { CreateInvitationRequest, Invitation, UserRole } from '../../types/user'
import { INVITATION_STATUS_LABELS, ROLE_LABELS, formatDate } from '../../utils/labels'
import { getErrorMessage } from '../../api/errors'

export function InvitationsPanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [email, setEmail] = useState('')
  const [roleToGrant, setRoleToGrant] = useState<UserRole>('OPERATOR')
  const [municipalityId, setMunicipalityId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const startInvitationsRequest = useLatestRequest()

  function reload() {
    const isCurrent = startInvitationsRequest()
    setLoading(true)
    listInvitations()
      .then((data) => {
        if (isCurrent()) setInvitations(data)
      })
      .catch((err) => {
        if (isCurrent()) setError(getErrorMessage(err, 'No se han podido cargar las invitaciones.'))
      })
      .finally(() => {
        if (isCurrent()) setLoading(false)
      })
  }

  useEffect(reload, [startInvitationsRequest])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const body: CreateInvitationRequest = { email }
      if (isSuperAdmin) {
        body.roleToGrant = roleToGrant
        body.municipalityId = municipalityId
      }
      await createInvitation(body)
      setEmail('')
      setMunicipalityId('')
      reload()
    } catch (err) {
      setError(getErrorMessage(err, 'No se ha podido crear la invitación. Revisa los datos.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRevoke(id: string) {
    try {
      await deleteInvitation(id)
      reload()
    } catch (err) {
      setError(getErrorMessage(err, 'No se ha podido revocar la invitación.'))
    }
  }

  return (
    <div>
      <form className="card inline-form" onSubmit={handleCreate}>
        <label className="field">
          <span>Email a invitar</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        {isSuperAdmin && (
          <>
            <label className="field">
              <span>Rol a otorgar</span>
              <select
                className="select"
                value={roleToGrant}
                onChange={(e) => setRoleToGrant(e.target.value as UserRole)}
              >
                <option value="OPERATOR">Operario</option>
                <option value="MUNICIPAL_ADMIN">Administrador municipal</option>
              </select>
            </label>
            <label className="field">
              <span>Código INE del municipio</span>
              <input
                value={municipalityId}
                onChange={(e) => setMunicipalityId(e.target.value)}
                required
              />
            </label>
          </>
        )}

        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Enviando…' : 'Crear invitación'}
        </button>
      </form>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <p className="hint">Cargando invitaciones…</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Rol</th>
              <th>Código</th>
              <th>Estado</th>
              <th>Caduca</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {invitations.map((inv) => (
              <tr key={inv.id}>
                <td>{inv.email}</td>
                <td>{ROLE_LABELS[inv.roleToGrant]}</td>
                <td>
                  <code>{inv.code}</code>
                </td>
                <td>{INVITATION_STATUS_LABELS[inv.status]}</td>
                <td>{formatDate(inv.expiresAt)}</td>
                <td>
                  {inv.status === 'PENDING' && (
                    <button className="btn-link" onClick={() => handleRevoke(inv.id)}>
                      Revocar
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {invitations.length === 0 && (
              <tr>
                <td colSpan={6} className="table-empty">
                  No hay invitaciones todavía.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  )
}
