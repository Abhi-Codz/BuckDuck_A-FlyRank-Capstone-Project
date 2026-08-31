import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'buckduck-theme'

function readStoredMode(): ThemeMode {
  try {
    // URL parameter takes precedence (useful for shareable screenshots,
    // debugging, and forced themes in dev). ?theme=light|dark|auto
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('theme')
      if (param === 'light' || param === 'dark' || param === 'auto') return param
    }
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'light' || v === 'dark' || v === 'auto') return v
  } catch {
    /* localStorage may be unavailable (private mode, SSR, etc.) */
  }
  return 'auto'
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

function applyMode(mode: ThemeMode): ResolvedTheme {
  if (typeof document === 'undefined') return 'light'
  const root = document.documentElement
  if (mode === 'light') {
    root.setAttribute('data-theme', 'light')
    return 'light'
  }
  if (mode === 'dark') {
    root.setAttribute('data-theme', 'dark')
    return 'dark'
  }
  // auto: remove override, let CSS media query decide
  root.removeAttribute('data-theme')
  return systemPrefersDark() ? 'dark' : 'light'
}

function syncThemeColor(resolved: ResolvedTheme) {
  // The <meta name="theme-color"> for the address bar / status bar tint.
  // Light tint: brand green. Dark tint: page bg.
  const lightMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][media*="light"]')
  const darkMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][media*="dark"]')
  if (resolved === 'dark') {
    if (darkMeta) darkMeta.setAttribute('content', '#0f1419')
    if (lightMeta) lightMeta.setAttribute('content', '#1a2028')
  } else {
    if (lightMeta) lightMeta.setAttribute('content', '#0b3d2e')
    if (darkMeta) darkMeta.setAttribute('content', '#0f1419')
  }
}

export function useTheme(): {
  mode: ThemeMode
  resolved: ResolvedTheme
  setMode: (mode: ThemeMode) => void
} {
  const [mode, setModeState] = useState<ThemeMode>(readStoredMode)
  const [resolved, setResolved] = useState<ResolvedTheme>(() => {
    if (typeof document === 'undefined') return 'light'
    const attr = document.documentElement.getAttribute('data-theme')
    if (attr === 'light' || attr === 'dark') return attr
    return systemPrefersDark() ? 'dark' : 'light'
  })

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next)
    try {
      if (next === 'auto') localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* swallow storage errors */
    }
    const r = applyMode(next)
    setResolved(r)
    syncThemeColor(r)
  }, [])

  // When in 'auto' mode, follow the system.
  useEffect(() => {
    if (mode !== 'auto') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => {
      const r = applyMode('auto')
      setResolved(r)
      syncThemeColor(r)
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [mode])

  // Re-apply on mount in case the inline pre-paint script and React's
  // first render disagree (e.g. SSR or stale tab).
  useEffect(() => {
    const r = applyMode(mode)
    setResolved(r)
    syncThemeColor(r)
  }, [mode])

  return { mode, resolved, setMode }
}
