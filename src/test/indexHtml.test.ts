import { describe, expect, it } from 'vitest'

const indexHtml = Object.values(
  import.meta.glob<string>('/index.html', { query: '?raw', import: 'default', eager: true }),
)[0]

describe('index.html', () => {
  it('declara la página en español (D1), para que Chrome no ofrezca traducirla', () => {
    expect(indexHtml).toMatch(/<html lang="es">/)
  })
})
