import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { TOKEN_STORAGE_KEY } from '../api/client'
import { makeUser, storedUser, storeSession } from '../test/fixtures'
import { api, server } from '../test/server'
import type { UserRole } from '../types/user'
import { AuthProvider, useAuth } from './AuthContext'

const ROLE_MISMATCH =
  'Este portal es solo para administradores municipales. Tu cuenta no tiene ese rol.'

function answerAuthWith(role: UserRole) {
  const body = { token: `token-${role}`, user: makeUser(role) }
  server.use(
    http.post(api('auth/login'), () => HttpResponse.json(body)),
    http.post(api('auth/register'), () => HttpResponse.json(body)),
  )
}

async function renderAuth() {
  const hook = renderHook(() => useAuth(), { wrapper: AuthProvider })
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false))
  return hook
}

describe('AuthContext', () => {
  it.each<UserRole>(['CITIZEN', 'OPERATOR'])('rechaza el login de un %s sin guardar nada', async (role) => {
    answerAuthWith(role)
    const { result } = await renderAuth()

    await expect(result.current.login('x@urvium.test', 'clave')).rejects.toThrow(ROLE_MISMATCH)

    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(storedUser()).toBeNull()
  })

  it('rechaza también el registro por invitación de un rol que no es admin', async () => {
    answerAuthWith('OPERATOR')
    const { result } = await renderAuth()

    await expect(
      result.current.register({ email: 'x@urvium.test', password: 'clave', name: 'X', invitationCode: 'ABC' }),
    ).rejects.toThrow(ROLE_MISMATCH)

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it.each<UserRole>(['MUNICIPAL_ADMIN', 'SUPER_ADMIN'])('acepta el login de un %s y guarda la sesión', async (role) => {
    answerAuthWith(role)
    const { result } = await renderAuth()

    await act(() => result.current.login('x@urvium.test', 'clave'))

    expect(result.current.user?.role).toBe(role)
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe(`token-${role}`)
    expect(storedUser()).toEqual(makeUser(role))
  })

  it('conserva la sesión al recargar la página', async () => {
    const admin = makeUser('MUNICIPAL_ADMIN')
    storeSession(admin)

    const { result } = await renderAuth()

    expect(result.current.user).toEqual(admin)
  })

  it('descarta una sesión guardada que no se puede leer', async () => {
    storeSession(makeUser('MUNICIPAL_ADMIN'))
    localStorage.setItem('urvium_portal_user', '{roto')

    const { result } = await renderAuth()

    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
  })

  it('cerrar sesión borra el token y el usuario', async () => {
    storeSession(makeUser('SUPER_ADMIN'))
    const { result } = await renderAuth()

    act(() => result.current.logout())

    expect(result.current.user).toBeNull()
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(storedUser()).toBeNull()
  })
})
