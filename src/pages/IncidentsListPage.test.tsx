import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { makeIncident, makeUser, storeSession } from '../test/fixtures'
import { api, requests, server } from '../test/server'
import { IncidentsListPage } from './IncidentsListPage'

const graffiti = makeIncident({
  id: 'inc-graffiti',
  title: 'Pintada en la fachada',
  category: 'GRAFFITI',
  status: 'RESOLVED',
  municipalityId: '28079',
})
const lighting = makeIncident({
  id: 'inc-lighting',
  title: 'Farola apagada',
  category: 'LIGHTING',
  status: 'RESOLVED',
  municipalityId: '08019',
})

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.search}</output>
}

function renderList(url: string) {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/incidencias" element={<IncidentsListPage />} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </AuthProvider>,
  )
}

/** El parámetro status de cada GET /incidencias, en orden (null = sin filtro). */
function statusRequested(): Array<string | null> {
  return requests
    .filter((r) => r.method === 'GET' && r.url.pathname.endsWith('/incidencias'))
    .map((r) => r.url.searchParams.get('status'))
}

describe('IncidentsListPage: filtros en la URL', () => {
  beforeEach(() => {
    storeSession(makeUser('SUPER_ADMIN'))
    server.use(
      http.get(api('incidencias'), () => HttpResponse.json([graffiti, lighting])),
      http.get(api('municipios'), () => HttpResponse.json([])),
    )
  })

  it('lee estado y categorías de la URL', async () => {
    renderList('/incidencias?status=RESOLVED&categories=GRAFFITI')

    expect(await screen.findByText('Pintada en la fachada')).toBeInTheDocument()
    expect(screen.queryByText('Farola apagada')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resueltas' })).toHaveClass('chip-active')
    expect(statusRequested()).toEqual(['RESOLVED'])
  })

  it('sin filtros en la URL pide las abiertas', async () => {
    renderList('/incidencias')

    await screen.findByText('Pintada en la fachada')
    expect(screen.getByRole('button', { name: 'Abiertas' })).toHaveClass('chip-active')
    expect(statusRequested()).toEqual(['OPEN'])
  })

  it('escribe el estado en la URL y lo quita al volver a «Abiertas»', async () => {
    const user = userEvent.setup()
    renderList('/incidencias?categories=GRAFFITI')
    await screen.findByText('Pintada en la fachada')

    await user.click(screen.getByRole('button', { name: 'Todas' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/incidencias?categories=GRAFFITI&status=ALL')
    await screen.findByText('Pintada en la fachada')

    await user.click(screen.getByRole('button', { name: 'Abiertas' }))
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/incidencias\?categories=GRAFFITI$/)
    await screen.findByText('Pintada en la fachada')

    expect(statusRequested()).toEqual(['OPEN', null, 'OPEN'])
  })

  it('escribe el código INE en la URL y filtra por él', async () => {
    const user = userEvent.setup()
    renderList('/incidencias?status=RESOLVED')
    await screen.findByText('Farola apagada')

    await user.type(screen.getByPlaceholderText('Código INE de municipio…'), '080')

    expect(screen.getByTestId('location')).toHaveTextContent('/incidencias?status=RESOLVED&municipio=080')
    expect(screen.getByText('Farola apagada')).toBeInTheDocument()
    expect(screen.queryByText('Pintada en la fachada')).not.toBeInTheDocument()
  })

  it('marcar una categoría la añade a la URL', async () => {
    const user = userEvent.setup()
    renderList('/incidencias?status=RESOLVED')
    await screen.findByText('Farola apagada')

    await user.click(screen.getByRole('checkbox', { name: 'Alumbrado' }))

    expect(screen.getByTestId('location')).toHaveTextContent('/incidencias?status=RESOLVED&categories=LIGHTING')
    expect(screen.queryByText('Pintada en la fachada')).not.toBeInTheDocument()
  })
})

describe('IncidentsListPage: nombres de municipios', () => {
  beforeEach(() => {
    storeSession(makeUser('SUPER_ADMIN'))
    server.use(
      http.get(api('incidencias'), () => HttpResponse.json([graffiti, lighting])),
      http.get(api('municipios'), ({ request }) => {
        const provincia = new URL(request.url).searchParams.get('provincia')
        return HttpResponse.json(
          provincia === '28'
            ? [{ ineCode: '28079', nombre: 'Madrid', provincia: '28' }]
            : [{ ineCode: '08019', nombre: 'Barcelona', provincia: '08' }],
        )
      }),
    )
  })

  it('pide cada provincia una sola vez aunque se vuelva a entrar en el listado', async () => {
    renderList('/incidencias?status=RESOLVED')
    expect(await screen.findByText('Madrid')).toBeInTheDocument()
    expect(await screen.findByText('Barcelona')).toBeInTheDocument()

    cleanup()
    renderList('/incidencias?status=RESOLVED')
    expect(await screen.findByText('Madrid')).toBeInTheDocument()
    expect(screen.getByText('Barcelona')).toBeInTheDocument()

    const provinces = requests
      .filter((r) => r.url.pathname.endsWith('/municipios'))
      .map((r) => r.url.searchParams.get('provincia'))
      .sort()
    expect(provinces).toEqual(['08', '28'])
  })
})
