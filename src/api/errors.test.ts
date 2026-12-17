import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import { getErrorMessage } from './errors'

const FALLBACK = 'No se ha podido guardar.'

function httpError(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, {}, {
    status,
    statusText: '',
    headers: {},
    config,
    data,
  })
}

describe('getErrorMessage', () => {
  it('usa el mensaje del backend cuando viene en {"error": ...}', () => {
    const err = httpError(409, { error: 'Ya existe una invitación para ese correo.' })
    expect(getErrorMessage(err, FALLBACK)).toBe('Ya existe una invitación para ese correo.')
  })

  it('usa el fallback si el mensaje del backend está vacío o no es texto', () => {
    expect(getErrorMessage(httpError(500, { error: '   ' }), FALLBACK)).toBe(FALLBACK)
    expect(getErrorMessage(httpError(500, { error: 42 }), FALLBACK)).toBe(FALLBACK)
    expect(getErrorMessage(httpError(502, '<html>Bad Gateway</html>'), FALLBACK)).toBe(FALLBACK)
  })

  it('nunca enseña el código HTTP', () => {
    expect(getErrorMessage(httpError(503, undefined), FALLBACK)).not.toMatch(/\d{3}/)
  })

  it('avisa de que no hay conexión cuando no llega respuesta', () => {
    const err = new AxiosError('Network Error', 'ERR_NETWORK')
    expect(getErrorMessage(err, FALLBACK)).toBe(
      'No se ha podido conectar con el servidor. Comprueba tu conexión.',
    )
  })

  it('usa el fallback con errores que no son de axios', () => {
    expect(getErrorMessage(new Error('boom'), FALLBACK)).toBe(FALLBACK)
    expect(getErrorMessage('cadena', FALLBACK)).toBe(FALLBACK)
  })
})
