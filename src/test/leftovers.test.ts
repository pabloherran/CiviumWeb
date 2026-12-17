import { describe, expect, it } from 'vitest'

describe('restos', () => {
  it('no vuelven los archivos que no usa nadie', () => {
    const leftovers = {
      ...import.meta.glob('/civium-web-portal/**'),
      ...import.meta.glob('/src/components/CiviumLogo.tsx'),
      ...import.meta.glob('/src/assets/vite.svg'),
      ...import.meta.glob('/public/icons.svg'),
    }
    expect(Object.keys(leftovers)).toEqual([])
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
