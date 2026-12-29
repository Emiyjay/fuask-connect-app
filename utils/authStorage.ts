import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'

// On web, keep profile PII in memory only. A reload restores it from /auth/me.
let webUserCache: string | null = null

async function getItem(key: string) {
  if (Platform.OS === 'web') {
    if (key === USER_KEY) {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(USER_KEY)
      return webUserCache
    }
    if (typeof sessionStorage === 'undefined') return null
    const current = sessionStorage.getItem(key)
    if (current) return current
    // Migrate older releases away from persistent localStorage token storage.
    const legacy = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null
    if (legacy) {
      sessionStorage.setItem(key, legacy)
      localStorage.removeItem(key)
    }
    return legacy
  }
  return SecureStore.getItemAsync(key)
}

async function setItem(key: string, value: string) {
  if (Platform.OS === 'web') {
    if (key === USER_KEY) {
      webUserCache = value
      return
    }
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, value)
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key)
    return
  }
  await SecureStore.setItemAsync(key, value)
}

async function removeItem(key: string) {
  if (Platform.OS === 'web') {
    if (key === USER_KEY) {
      webUserCache = null
      return
    }
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key)
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key)
    return
  }
  await SecureStore.deleteItemAsync(key)
}

export const authStorage = {
  getToken: () => getItem(TOKEN_KEY),
  getUser: async <T = unknown>(): Promise<T | null> => {
    const raw = await getItem(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      await removeItem(USER_KEY)
      return null
    }
  },
  saveSession: async (token: string, user: unknown) => {
    await setItem(TOKEN_KEY, token)
    await setItem(USER_KEY, JSON.stringify(user))
  },
  saveUser: (user: unknown) => setItem(USER_KEY, JSON.stringify(user)),
  clearSession: async () => {
    await removeItem(TOKEN_KEY)
    await removeItem(USER_KEY)
  },
}
