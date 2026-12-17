import { useCallback, useEffect, useRef } from 'react'

/**
 * Para descartar respuestas que llegan tarde. Cada llamada a `start()` marca
 * una petición nueva y devuelve `isCurrent()`, que solo es verdadero mientras
 * esa sea la última petición iniciada y el componente siga montado. Así, una
 * respuesta lenta no pisa a otra más reciente (por ejemplo, al pasar de una
 * incidencia a otra o al recargar dos veces seguidas).
 */
export function useLatestRequest(): () => () => boolean {
  const latest = useRef(0)

  useEffect(
    () => () => {
      latest.current += 1
    },
    [],
  )

  return useCallback(() => {
    latest.current += 1
    const request = latest.current
    return () => request === latest.current
  }, [])
}
