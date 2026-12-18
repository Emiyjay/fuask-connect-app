import { Platform } from 'react-native'
import api from '../config/api'
import { authStorage } from './authStorage'

/**
 * Revokes the current server session before clearing browser state.
 * Browser logout fails closed when the cookie cannot be revoked.
 * Native logout retains the existing local-clear fallback.
 */
export async function logoutCurrentSession(): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      let csrfToken = await authStorage.getCsrfToken()
      if (!csrfToken) {
        const response = await api.get('/auth/csrf')
        csrfToken = response.data?.csrfToken
        if (typeof csrfToken !== 'string' || csrfToken.length < 32) return false
        await authStorage.setCsrfToken(csrfToken)
      }

      await api.post('/auth/logout', {}, {
        headers: { 'X-CSRF-Token': csrfToken },
        withCredentials: true,
      })
      await authStorage.clearSession()
      return true
    } catch (error: any) {
      if (error?.response?.status === 401) {
        // The server has already rejected the session as unauthenticated.
        await authStorage.clearSession()
        return true
      }
      // Do not pretend logout succeeded if the browser cookie may still work.
      return false
    }
  }

  const token = await authStorage.getToken()
  try {
    if (token) {
      await api.post('/auth/logout', {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
    }
  } catch {
    // Preserve existing native behavior: clear this device even offline.
  } finally {
    await authStorage.clearSession()
  }
  return true
}
