import { useShallow } from 'zustand/react/shallow'
import { useWorkspace } from '@/stores/workspace'

const attributeNames = ['windowMaterial', 'defaultRadius', 'defaultAccent', 'defaultSurface', 'defaultNavStyle', 'defaultDensity'] as const
type DefaultThemeAttributes = Record<(typeof attributeNames)[number], string | undefined>

export function useDefaultThemeAttributes(): DefaultThemeAttributes {
  return useWorkspace(useShallow(({ preferences }) => ({
    windowMaterial: preferences?.window_translucent_material === false ? 'opaque' : undefined,
    defaultRadius: preferences?.default_theme_radius,
    defaultAccent: preferences?.default_theme_accent,
    defaultSurface: preferences?.default_theme_surface,
    defaultNavStyle: preferences?.default_theme_nav_style,
    defaultDensity: preferences?.default_theme_density,
  })))
}

export function applyDefaultThemeAttributes(root: HTMLElement, attributes?: DefaultThemeAttributes) {
  for (const name of attributeNames) {
    const value = attributes?.[name]
    if (value && value !== 'default') root.dataset[name] = value
    else delete root.dataset[name]
  }
}
