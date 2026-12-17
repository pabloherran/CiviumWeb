import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { api, requests, server } from '../test/server'
import { useMunicipalityNames } from './useMunicipalityNames'

function provincesRequested(): Array<string | null> {
  return requests
    .filter((r) => r.url.pathname.endsWith('/municipios'))
    .map((r) => r.url.searchParams.get('provincia'))
}

describe('useMunicipalityNames', () => {
  it('pide cada provincia una vez, con el listado completo, y comparte el resultado', async () => {
    server.use(
      http.get(api('municipios'), () =>
        HttpResponse.json([
          { ineCode: '28079', nombre: 'Madrid', provincia: '28' },
          { ineCode: '28005', nombre: 'Alcalá de Henares', provincia: '28' },
        ]),
      ),
    )

    const first = renderHook(() => useMunicipalityNames(['28079', '28005', null, '2']))
    const second = renderHook(() => useMunicipalityNames(['28005']))

    await waitFor(() => expect(first.result.current['28079']).toBe('Madrid'))
    expect(second.result.current['28005']).toBe('Alcalá de Henares')
    expect(provincesRequested()).toEqual(['28'])
    const [request] = requests
    expect(request.url.searchParams.get('limit')).toBe('10000')
    expect(request.url.searchParams.get('query')).toBe('')
  })

  it('si una provincia falla, la vuelve a pedir la siguiente página que la necesite', async () => {
    // server.use antepone: la respuesta fallida (solo una vez) va la última.
    server.use(
      http.get(api('municipios'), () =>
        HttpResponse.json([{ ineCode: '08019', nombre: 'Barcelona', provincia: '08' }]),
      ),
    )
    server.use(http.get(api('municipios'), () => HttpResponse.json({ error: 'caído' }, { status: 503 }), { once: true }))

    const failed = renderHook(() => useMunicipalityNames(['08019']))
    await waitFor(() => expect(provincesRequested()).toHaveLength(1))
    await new Promise((resolve) => setTimeout(resolve, 50)) // deja que llegue el error
    expect(failed.result.current['08019']).toBeUndefined()
    failed.unmount()

    const retried = renderHook(() => useMunicipalityNames(['08019']))
    await waitFor(() => expect(retried.result.current['08019']).toBe('Barcelona'))
    expect(provincesRequested()).toEqual(['08', '08'])
  })
})
