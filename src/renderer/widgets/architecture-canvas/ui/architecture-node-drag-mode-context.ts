import { createContext, useContext } from 'react'

export const ArchitectureNodeDragModeContext = createContext(false)

export function useArchitectureNodeDragMode(): boolean {
  return useContext(ArchitectureNodeDragModeContext)
}
