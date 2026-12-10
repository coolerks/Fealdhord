import { createContext, useContext } from 'react'

export const OpenUINestedSurface = createContext(false)

export function useOpenUINestedSurface() {
  return useContext(OpenUINestedSurface)
}
