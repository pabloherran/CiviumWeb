import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useLatestRequest } from './useLatestRequest'

describe('useLatestRequest', () => {
  it('solo la última petición iniciada sigue vigente', () => {
    const { result } = renderHook(() => useLatestRequest())

    const first = result.current()
    expect(first()).toBe(true)
    const second = result.current()

    expect(first()).toBe(false)
    expect(second()).toBe(true)
  })

  it('ninguna sigue vigente cuando el componente se desmonta', () => {
    const { result, unmount } = renderHook(() => useLatestRequest())
    const request = result.current()

    unmount()

    expect(request()).toBe(false)
  })

  it('devuelve siempre la misma función, para usarla en dependencias', () => {
    const { result, rerender } = renderHook(() => useLatestRequest())
    const start = result.current
    rerender()
    expect(result.current).toBe(start)
  })
})
