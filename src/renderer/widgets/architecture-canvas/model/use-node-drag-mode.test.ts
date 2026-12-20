// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useNodeDragMode } from './use-node-drag-mode'

describe('useNodeDragMode', () => {
  it('enables node dragging only while Alt is held and resets on blur', () => {
    const { result } = renderHook(() => useNodeDragMode())
    expect(result.current).toBe(false)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt' }))
    })
    expect(result.current).toBe(true)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt' }))
    })
    expect(result.current).toBe(false)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt' }))
      window.dispatchEvent(new Event('blur'))
    })
    expect(result.current).toBe(false)
  })
})
