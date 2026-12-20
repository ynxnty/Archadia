import { useEffect, useState } from 'react'

const NODE_DRAG_MODIFIER_KEY = 'Alt'

/**
 * Nodes are only draggable while the Option (Alt) key is held down.
 * Without the modifier, dragging anywhere on the canvas pans the viewport.
 */
export function useNodeDragMode(): boolean {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === NODE_DRAG_MODIFIER_KEY) {
        setEnabled(true)
      }
    }
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === NODE_DRAG_MODIFIER_KEY) {
        setEnabled(false)
      }
    }
    const handleBlur = () => setEnabled(false)

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [])

  return enabled
}
