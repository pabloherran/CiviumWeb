import { describe, expect, it } from 'vitest'

describe('restos', () => {
  it('no vuelven los archivos que no usa nadie', () => {
    const leftovers = {
      ...import.meta.glob('/src/assets/vite.svg'),
      ...import.meta.glob('/public/icons.svg'),
    }
    expect(Object.keys(leftovers)).toEqual([])
  })

  it('nada del portal lleva el nombre antiguo de la marca, ni en el nombre ni en el contenido', () => {
    // Troceado para que este test no se encuentre a sí mismo.
    const oldName = new RegExp(['civ', 'ium'].join(''), 'i')
    const files = import.meta.glob<string>(
      ['/src/**/*', '/public/**/*', '/e2e/**/*.ts', '/*.{ts,json,html,md}', '/.github/**/*', '!**/*.png', '!**/*.woff2'],
      { query: '?raw', import: 'default', eager: true },
    )
    expect(Object.keys(files)).toContain('/src/App.tsx')
    for (const [path, text] of Object.entries(files)) {
      expect(path).not.toMatch(oldName)
      expect(text, path).not.toMatch(oldName)
    }
  })

  it('ningún README apunta al dominio antiguo', () => {
    const readmes = import.meta.glob<string>(['/README.md', '/**/README.md', '!**/node_modules/**'], {
      query: '?raw',
      import: 'default',
      eager: true,
    })
    expect(Object.keys(readmes)).toContain('/README.md')
    for (const [path, text] of Object.entries(readmes)) {
      expect(text, path).not.toContain('urvium.app')
    }
  })
})
