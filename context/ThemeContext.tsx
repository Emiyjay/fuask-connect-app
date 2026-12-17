import React, { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react'
import { useColorScheme } from 'react-native'
import { authStorage } from '../utils/authStorage'

export type ThemePreference = 'system' | 'light' | 'dark'

const palettes = {
  light: {
    mode: 'light' as const,
    background: '#f5f7f6',
    surface: '#ffffff',
    surfaceAlt: '#edf2ef',
    text: '#202923',
    textMuted: '#68756d',
    border: '#e1e8e3',
    primary: '#1a7a3c',
    primarySoft: '#e7f3eb',
    danger: '#c0392b',
    overlay: 'rgba(0,0,0,0.42)',
    tabBar: '#ffffff',
  },
  dark: {
    mode: 'dark' as const,
    background: '#101713',
    surface: '#18221c',
    surfaceAlt: '#223027',
    text: '#edf4ef',
    textMuted: '#a2b2a7',
    border: '#2b3a30',
    primary: '#69c58a',
    primarySoft: '#203c2b',
    danger: '#ff8178',
    overlay: 'rgba(0,0,0,0.68)',
    tabBar: '#18221c',
  },
}

type ThemeColors = typeof palettes.light | typeof palettes.dark
type ThemeContextValue = {
  preference: ThemePreference
  setPreference: (value: ThemePreference) => Promise<void>
  colors: ThemeColors
  isDark: boolean
  ready: boolean
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const STORAGE_KEY = 'fuask-connect-theme'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme()
  const [preference, setPreferenceState] = useState<ThemePreference>('system')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    authStorage.getUser<{ theme?: ThemePreference }>().then(() => undefined).catch(() => undefined)
    // Theme preference is stored separately from authentication credentials.
    const saved = typeof localStorage !== 'undefined' && globalThis.localStorage
      ? globalThis.localStorage.getItem(STORAGE_KEY)
      : null
    if (active && (saved === 'light' || saved === 'dark' || saved === 'system')) {
      setPreferenceState(saved)
    }
    setReady(true)
    return () => { active = false }
  }, [])

  const setPreference = useCallback(async (value: ThemePreference) => {
    setPreferenceState(value)
    if (typeof localStorage !== 'undefined') {
      globalThis.localStorage.setItem(STORAGE_KEY, value)
    }
  }, [])

  const isDark = preference === 'system' ? systemScheme === 'dark' : preference === 'dark'
  const colors = isDark ? palettes.dark : palettes.light
  const value = useMemo(() => ({ preference, setPreference, colors, isDark, ready }), [preference, setPreference, colors, isDark, ready])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useAppTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useAppTheme must be used inside ThemeProvider')
  return context
}
