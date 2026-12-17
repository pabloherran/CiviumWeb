import { delay, http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { api, server } from '../test/server'
import { apiClient } from './client'
import { getErrorMessage } from './errors'
import { downloadIncidentPdf, getIncidents } from './incidents'
import { downloadPurgeBatchPdf } from './purge'
import { exportStatisticsPdf } from './statistics'

/** Tiempo de espera con el que salió cada petición, leído en un interceptor. */
function recordTimeouts() {
  const seen: Array<number | undefined> = []
  const id = apiClient.interceptors.request.use((config) => {
    seen.push(config.timeout)
    return config
  })
  return { seen, stop: () => apiClient.interceptors.request.eject(id) }
}

describe('tiempos de espera (D2)', () => {
  let stop = () => {}
  afterEach(() => stop())

  it('las peticiones normales esperan 30 s como mucho', async () => {
    const recorder = recordTimeouts()
    stop = recorder.stop
    server.use(http.get(api('incidencias'), () => HttpResponse.json([])))

    await getIncidents()

    expect(recorder.seen).toEqual([30_000])
  })

  it('los PDF, que el backend tarda en generar, esperan 2 minutos', async () => {
    const recorder = recordTimeouts()
    stop = recorder.stop
    // Cuerpo de texto y no un Blob: el Blob de jsdom no vale como cuerpo de
    // la respuesta simulada en Node 22, y MSW contestaría con un 500.
    const pdf = () => new HttpResponse('%PDF', { headers: { 'Content-Type': 'application/pdf' } })
    server.use(
      http.get(api('incidencias/inc-1/pdf'), pdf),
      http.get(api('admin/purge-batches/pb-1/pdf'), pdf),
      http.get(api('estadisticas/pdf'), pdf),
    )

    await downloadIncidentPdf('inc-1')
    await downloadPurgeBatchPdf('pb-1')
    await exportStatisticsPdf({})

    expect(recorder.seen).toEqual([120_000, 120_000, 120_000])
  })

  it('si el backend no contesta a tiempo, se ve el mensaje de error de siempre', async () => {
    server.use(
      http.get(api('incidencias'), async () => {
        await delay('infinite')
        return HttpResponse.json([])
      }),
    )

    const error = await apiClient.get('incidencias', { timeout: 50 }).catch((err: unknown) => err)

    expect(getErrorMessage(error, 'fallback')).toBe(
      'No se ha podido conectar con el servidor. Comprueba tu conexión.',
    )
  })
})
