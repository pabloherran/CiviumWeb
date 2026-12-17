import { describe, expect, it } from 'vitest'
import mapPage from '../pages/IncidentsMapPage.tsx?raw'

describe('IncidentsMapPage', () => {
  it('no lleva estilos escritos dentro del código (C2): van en index.css', () => {
    expect(mapPage).not.toMatch(/style=\{\{/)
  })
})
