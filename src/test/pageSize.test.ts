import { describe, expect, it } from 'vitest'

/**
 * C1: las páginas largas se dividieron en piezas (carpetas `users/`,
 * `statistics/` e `incidentDetail/`). Este límite avisa si una página vuelve
 * a crecer tanto que mezcla carga de datos, diálogos y tablas.
 */
const MAX_LINES = 350

describe('tamaño de las páginas', () => {
  it(`ningún archivo de src/pages pasa de ${MAX_LINES} líneas`, () => {
    const pages = import.meta.glob<string>(['/src/pages/**/*.tsx', '!**/*.test.tsx'], {
      query: '?raw',
      import: 'default',
      eager: true,
    })
    expect(Object.keys(pages).length).toBeGreaterThan(10)
    const tooLong = Object.entries(pages)
      .map(([path, text]) => [path, text.split('\n').length] as const)
      .filter(([, lines]) => lines > MAX_LINES)
    expect(tooLong).toEqual([])
  })
})
