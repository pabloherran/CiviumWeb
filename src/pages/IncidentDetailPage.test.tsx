import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { createMemoryRouter, MemoryRouter, Route, RouterProvider, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { makeIncident, makeUser, storeSession } from '../test/fixtures'
import { api, requests, server, writeRequests } from '../test/server'
import type { Incident } from '../types/incident'
import type { UserRole } from '../types/user'
import { IncidentDetailPage } from './IncidentDetailPage'

const operator = makeUser('OPERATOR', { id: 'op-1', name: 'Lucía Operaria' })

/** Abre el detalle de `incident` viniendo del listado, con el backend simulado. */
function renderDetail(incident: Incident, role: UserRole = 'MUNICIPAL_ADMIN') {
  storeSession(makeUser(role))
  const updated = { ...incident }
  server.use(
    http.get(api(`incidencias/${incident.id}`), () => HttpResponse.json(incident)),
    http.get(api('admin/users'), () => HttpResponse.json([operator])),
    http.post(api(`incidencias/${incident.id}/assign`), () =>
      HttpResponse.json({ ...updated, status: 'IN_PROGRESS', assignedTo: 'op-1' }),
    ),
    http.delete(api(`incidencias/${incident.id}/assign`), () =>
      HttpResponse.json({ ...updated, status: 'OPEN', assignedTo: null }),
    ),
    http.patch(api(`incidencias/${incident.id}/status`), () =>
      HttpResponse.json({ ...updated, status: 'IN_PROGRESS' }),
    ),
    http.delete(api(`incidencias/${incident.id}`), () => new HttpResponse(null, { status: 204 })),
  )
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/incidencias?status=ALL', `/incidencias/${incident.id}`]} initialIndex={1}>
        <Routes>
          <Route path="/incidencias" element={<p>Listado de incidencias</p>} />
          <Route path="/incidencias/:id" element={<IncidentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('IncidentDetailPage: acciones', () => {
  it('asigna la incidencia al operario elegido', async () => {
    const user = userEvent.setup()
    renderDetail(makeIncident())

    await user.selectOptions(await screen.findByRole('combobox'), 'op-1')
    await user.click(screen.getByRole('button', { name: 'Asignar' }))

    await waitFor(() =>
      expect(writeRequests()).toEqual([
        { method: 'POST', path: '/incidencias/inc-1/assign', body: { operatorId: 'op-1' } },
      ]),
    )
    const usersRequest = requests.find((r) => r.url.pathname === '/admin/users')
    expect(usersRequest?.url.searchParams.get('municipalityId')).toBe('28079')
  })

  it('quita la asignación tras confirmarlo', async () => {
    const user = userEvent.setup()
    renderDetail(
      makeIncident({ status: 'IN_PROGRESS', assignedTo: 'op-1', assignedToName: 'Lucía Operaria' }),
    )

    await user.click(await screen.findByRole('button', { name: 'Quitar asignación' }))
    expect(writeRequests()).toEqual([])
    const [, confirm] = screen.getAllByRole('button', { name: 'Quitar asignación' })
    await user.click(confirm)

    await waitFor(() =>
      expect(writeRequests()).toEqual([
        { method: 'DELETE', path: '/incidencias/inc-1/assign', body: undefined },
      ]),
    )
  })

  it('reabre una incidencia resuelta tras confirmarlo', async () => {
    const user = userEvent.setup()
    renderDetail(makeIncident({ status: 'RESOLVED', assignedTo: 'op-1', resolvedBy: 'op-1' }))

    await user.click(await screen.findByRole('button', { name: 'Reabrir incidencia' }))
    expect(writeRequests()).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Reabrir' }))

    await waitFor(() =>
      expect(writeRequests()).toEqual([
        { method: 'PATCH', path: '/incidencias/inc-1/status', body: { resolved: false } },
      ]),
    )
  })

  it('el super admin la borra tras confirmarlo y vuelve al listado', async () => {
    const user = userEvent.setup()
    renderDetail(makeIncident(), 'SUPER_ADMIN')

    await user.click(await screen.findByRole('button', { name: 'Eliminar incidencia' }))
    expect(writeRequests()).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Eliminar definitivamente' }))

    expect(await screen.findByText('Listado de incidencias')).toBeInTheDocument()
    expect(writeRequests()).toEqual([{ method: 'DELETE', path: '/incidencias/inc-1', body: undefined }])
  })

  it('el admin municipal no puede borrarla', async () => {
    renderDetail(makeIncident())

    await screen.findByRole('button', { name: 'Asignar' })
    expect(screen.queryByRole('button', { name: 'Eliminar incidencia' })).not.toBeInTheDocument()
  })
})

describe('IncidentDetailPage: respuestas que llegan tarde', () => {
  it('no pinta la incidencia anterior si su respuesta llega después de cambiar de incidencia', async () => {
    storeSession(makeUser('MUNICIPAL_ADMIN'))
    const first = makeIncident({ id: 'inc-1', title: 'Farola apagada' })
    const second = makeIncident({ id: 'inc-2', title: 'Bache en la acera' })
    server.use(
      http.get(api('incidencias/inc-1'), async () => {
        await delay(150)
        return HttpResponse.json(first)
      }),
      http.get(api('incidencias/inc-2'), () => HttpResponse.json(second)),
      http.get(api('admin/users'), () => HttpResponse.json([operator])),
    )
    const router = createMemoryRouter(
      [{ path: '/incidencias/:id', element: <IncidentDetailPage /> }],
      { initialEntries: ['/incidencias/inc-1'] },
    )
    render(
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>,
    )

    await act(() => router.navigate('/incidencias/inc-2'))
    expect(await screen.findByText('Bache en la acera')).toBeInTheDocument()

    await act(() => delay(250))
    expect(screen.getByText('Bache en la acera')).toBeInTheDocument()
    expect(screen.queryByText('Farola apagada')).not.toBeInTheDocument()
  })
})
