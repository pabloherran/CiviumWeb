import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'
import appSource from './App.tsx?raw'
import { makeIncident, makeUser, storeSession } from './test/fixtures'
import { api, server } from './test/server'

describe('App: cada página se carga al abrirla (D4)', () => {
  it('solo el login va en el paquete inicial; el resto de páginas se importan bajo demanda', () => {
    const staticPageImports = [...appSource.matchAll(/^import .* from '\.\/pages\/(\w+)'/gm)].map((m) => m[1])
    expect(staticPageImports).toEqual(['LoginPage'])
    expect(appSource).toMatch(/lazy\(/)
  })

  it('una ruta protegida pinta su página, con el menú, cuando llega su parte', async () => {
    storeSession(makeUser('SUPER_ADMIN'))
    server.use(http.get(api('incidencias'), () => HttpResponse.json([makeIncident()])))

    render(
      <MemoryRouter initialEntries={['/incidencias']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Bache en la calzada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mapa' })).toBeInTheDocument()
  })

  it('las páginas públicas también se cargan', async () => {
    render(
      <MemoryRouter initialEntries={['/recuperar-contrasena']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Email')).toBeInTheDocument()
  })
})
