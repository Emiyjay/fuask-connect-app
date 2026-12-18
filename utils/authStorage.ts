import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'

let browserCsrfToken: string | null = null
let browserUser: unknown = null

async function removeLegacyBrowserCredentials() {
  if (Platform.OS !== 'web') return
  try {
    globalThis.localStorage.removeItem(TOKEN_KEY)
    globalThis.localStorage.removeItem(USER_KEY)
  } catch {
    // Storage may be unavailable; browser authentication never reads from it.
  }
}

async function getItem(key: string) {
  if (Platform.OS === 'web') {
    await removeLegacyBrowserCredentials()
    return null
  }
  return SecureStore.getItemAsync(key)
}

async function setItem(key: string, value: string) {
  if (Platform.OS === 'web') return
  await SecureStore.setItemAsync(key, value)
}

async function removeItem(key: string) {
  if (Platform.OS === 'web') {
    await removeLegacyBrowserCredentials()
    return
  }
  await SecureStore.deleteItemAsync(key)
}

export const authStorage = {
  getToken: () => getItem(TOKEN_KEY),
  getCsrfToken: async () => Platform.OS === 'web' ? browserCsrfToken : null,
  getAuthHeaders: async (token?: string | null) => {
    if (Platform.OS === 'web') return {}
    const bearerToken = token || await SecureStore.getItemAsync(TOKEN_KEY)
    return bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}
  },
  setCsrfToken: async (token: string) => {
    if (Platform.OS === 'web') browserCsrfToken = token
  },
  getUser: async <T = unknown>(): Promise<T | null> => {
    if (Platform.OS === 'web') return (browserUser as T | null) ?? null
    const raw = await SecureStore.getItemAsync(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      await removeItem(USER_KEY)
      return null
    }
  },
  saveSession: async (token: string | null, user: unknown, csrfToken?: string) => {
    if (Platform.OS === 'web') {
      if (!csrfToken || csrfToken.length < 32) {
        throw new Error('A valid browser CSRF token is required to establish a web session.')
      }
      browserCsrfToken = csrfToken
      browserUser = user
      await removeLegacyBrowserCredentials()
      return
    }
    if (!token) throw new Error('The native session token is missing.')
    await setItem(TOKEN_KEY, token)
    await setItem(USER_KEY, JSON.stringify(user))
  },
  saveBrowserSession: async (csrfToken: string, user: unknown) => {
    if (Platform.OS !== 'web') throw new Error('Browser session storage is only available on web.')
    if (!csrfToken || csrfToken.length < 32) throw new Error('Invalid browser CSRF token.')
    browserCsrfToken = csrfToken
    browserUser = user
    await removeLegacyBrowserCredentials()
  },
  saveUser: async (user: unknown) => {
    if (Platform.OS === 'web') {
      browserUser = user
      await removeLegacyBrowserCredentials()
      return
    }
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user))
  },
  clearSession: async () => {
    if (Platform.OS === 'web') {
      browserCsrfToken = null
      browserUser = null
      await removeLegacyBrowserCredentials()
      return
    }
    await removeItem(TOKEN_KEY)
    await removeItem(USER_KEY)
  },
}
