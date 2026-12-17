import { useEffect, useState } from 'react'
import { apiClient } from '../api/client'

interface AuthenticatedImageProps {
  /** Ruta relativa que devuelve el backend, p. ej. "/uploads/{id}/123.jpg". */
  src: string
  alt: string
  className?: string
}

/**
 * <img> para fotos de incidencias.
 *
 * El endpoint /uploads/... exige JWT (en la app Android, Coil añade el token
 * con un interceptor). Un <img src="..."> del navegador no puede mandar
 * cabeceras, así que pedimos el binario con axios (que ya añade el token vía
 * interceptor) y lo mostramos como blob: URL.
 *
 * No hace falta caché propia: el backend responde a las fotos con
 * "Cache-Control: private, max-age=31536000, immutable" (cada URL es única),
 * y la caché HTTP del navegador también sirve a estas peticiones, así que
 * volver a abrir un detalle no descarga la foto otra vez.
 */
export function AuthenticatedImage({ src, alt, className }: AuthenticatedImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    let currentUrl: string | null = null
    setError(false)
    setObjectUrl(null)

    apiClient
      .get(src, { responseType: 'blob' })
      .then((res) => {
        if (cancelled) return
        currentUrl = URL.createObjectURL(res.data)
        setObjectUrl(currentUrl)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })

    return () => {
      cancelled = true
      if (currentUrl) URL.revokeObjectURL(currentUrl)
    }
  }, [src])

  if (error) return <p className="hint">No se ha podido cargar la foto.</p>
  if (!objectUrl) return <p className="hint">Cargando foto…</p>

  return <img className={className} src={objectUrl} alt={alt} />
}
