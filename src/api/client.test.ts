import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, requests, server } from '../test/server'
import { login } from './auth'
import { loginRedirect, TOKEN_STORAGE_KEY } from './client'
import { getIncidents } from './incidents'

function unauthorized() {
  return HttpResponse.json({ error: 'Sesión caducada' }, { status: 401 })
}

describe('apiClient', () => {
  beforeEach(() => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'token-guardado')
    localStorage.setItem('urvium_portal_user', '{"name":"Admin"}')
    window.history.pushState({}, '', '/incidencias')
  })

  it('manda el token guardado en la cabecera Authorization', async () => {
    let authorization: string | null = null
    server.use(
      http.get(api('incidencias'), ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json([])
      }),
    )

    await getIncidents()

    expect(authorization).toBe('Bearer token-guardado')
  })

  it('ante un 401 borra la sesión y vuelve al login', async () => {
    const redirect = vi.spyOn(loginRedirect, 'go').mockImplementation(() => {})
    server.use(http.get(api('incidencias'), unauthorized))

    await expect(getIncidents()).rejects.toMatchObject({ response: { status: 401 } })

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem('urvium_portal_user')).toBeNull()
    expect(redirect).toHaveBeenCalledTimes(1)
    expect(requests).toHaveLength(1)
  })

  it('no redirige si ya está en la página de login', async () => {
    window.history.pushState({}, '', '/login')
    const redirect = vi.spyOn(loginRedirect, 'go').mockImplementation(() => {})
    server.use(http.get(api('incidencias'), unauthorized))

    await expect(getIncidents()).rejects.toBeTruthy()

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(redirect).not.toHaveBeenCalled()
  })

  it('un 401 del propio login no toca la sesión ni redirige', async () => {
    const redirect = vi.spyOn(loginRedirect, 'go').mockImplementation(() => {})
    server.use(
      http.post(api('auth/login'), () =>
        HttpResponse.json({ error: 'Credenciales incorrectas' }, { status: 401 }),
      ),
    )

    await expect(login({ email: 'a@b.es', password: 'mal' })).rejects.toMatchObject({
      response: { status: 401 },
    })

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('token-guardado')
    expect(redirect).not.toHaveBeenCalled()
  })
})
