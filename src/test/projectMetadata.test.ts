import { describe, expect, it } from 'vitest'
import ciWorkflow from '../../.github/workflows/ci.yml?raw'
import nvmrc from '../../.nvmrc?raw'
import packageLockRaw from '../../package-lock.json?raw'
import packageJsonRaw from '../../package.json?raw'

const pkg = JSON.parse(packageJsonRaw) as { version: string; engines: { node: string } }
const lock = JSON.parse(packageLockRaw) as { version: string; packages: Record<string, { version?: string }> }

describe('metadatos del proyecto', () => {
  it('package.json lleva la versión real del portal', () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/)
    expect(pkg.version).not.toBe('0.0.0')
  })

  it('package-lock.json lleva la misma versión', () => {
    expect(lock.version).toBe(pkg.version)
    expect(lock.packages[''].version).toBe(pkg.version)
  })

  it('el Node de .nvmrc cumple engines', () => {
    const [minMajor, minMinor] = pkg.engines.node.replace('>=', '').split('.').map(Number)
    // .nvmrc puede dar solo la versión mayor: entonces vale la última de esa rama.
    const [major, minor = Infinity] = nvmrc.trim().split('.').map(Number)
    expect(major > minMajor || (major === minMajor && minor >= minMinor)).toBe(true)
  })

  it('engines exige Node 22 o superior, porque Railway elige la versión con él', () => {
    const minMajor = Number(pkg.engines.node.replace('>=', '').split('.')[0])
    expect(minMajor).toBeGreaterThanOrEqual(22)
  })

  it('el CI usa el Node de .nvmrc', () => {
    expect(ciWorkflow).toContain('node-version-file: .nvmrc')
    expect(ciWorkflow).not.toMatch(/node-version:\s*\d/)
  })
})
