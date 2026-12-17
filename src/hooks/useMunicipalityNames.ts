import { useEffect, useSyncExternalStore } from 'react'
import { searchMunicipalities } from '../api/municipalities'

/**
 * Nombres de municipio (código INE -> nombre) compartidos por todas las
 * páginas mientras dure la sesión del navegador. Se piden por provincia
 * (2 primeros dígitos del INE), con el listado completo de cada una, y cada
 * provincia se pide una sola vez: volver a una página ya no repite las
 * peticiones.
 */
let names: Record<string, string> = {}
const provinceRequests = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getNames(): Record<string, string> {
  return names
}

function loadProvince(code: string): void {
  if (provinceRequests.has(code)) return
  const request = searchMunicipalities(code, '', 10000).then(
    (municipalities) => {
      if (municipalities.length === 0) return
      names = { ...names }
      municipalities.forEach((m) => {
        names[m.ineCode] = m.nombre
      })
      listeners.forEach((listener) => listener())
    },
    () => {
      // Si falla, la próxima página que la necesite lo vuelve a intentar.
      provinceRequests.delete(code)
    },
  )
  provinceRequests.set(code, request)
}

/**
 * Devuelve los nombres conocidos y pide los de las provincias de `ineCodes`
 * que aún no se tengan. Un código sin nombre todavía no está en el objeto.
 */
export function useMunicipalityNames(ineCodes: Iterable<string | null | undefined>): Record<string, string> {
  const provinceKey = [
    ...new Set(
      [...ineCodes]
        .filter((id): id is string => !!id && id.length >= 2)
        .map((id) => id.slice(0, 2)),
    ),
  ]
    .sort()
    .join(',')

  useEffect(() => {
    if (provinceKey) provinceKey.split(',').forEach(loadProvince)
  }, [provinceKey])

  return useSyncExternalStore(subscribe, getNames)
}

/** Solo para los tests: vacía la caché entre un test y otro. */
export function resetMunicipalityNamesCache(): void {
  names = {}
  provinceRequests.clear()
}
