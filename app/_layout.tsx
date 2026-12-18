import 'react-native-get-random-values'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native'
import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
} from 'expo-router'
import api from '../config/api'
import { ThemeProvider } from '../context/ThemeContext'
import { authStorage } from '../utils/authStorage'

const PUBLIC_ROUTES = new Set([
  'index',
  'landing',
  'get-started',
  'login',
  'register',
  'verify',
  'forgot-password',
  'privacy',
  'terms',
  'about',
])

function RootNavigator() {
  const router = useRouter()
  const segments = useSegments()
  const navigationState = useRootNavigationState()
  const [checkingSession, setCheckingSession] = useState(true)
  const checkedRef = useRef(false)

  useEffect(() => {
    if (!navigationState?.key || checkedRef.current || segments.length < 1) {
      return
    }

    checkedRef.current = true

    async function restoreSession() {
      const firstRoute = segments[0]
      const isPublicRoute = PUBLIC_ROUTES.has(firstRoute)

      try {
        if (Platform.OS === 'web') {
          let csrfResponse
          try {
            csrfResponse = await api.get('/auth/csrf')
          } catch (error: any) {
            const status = error.response?.status
            if (status === 401 || status === 403) {
              await authStorage.clearSession()
              if (!isPublicRoute) router.replace('/login')
            }
            // Network and server failures are transient: preserve the current
            // route and do not erase in-memory session state.
            return
          }

          const csrfToken = csrfResponse.data?.csrfToken
          if (typeof csrfToken !== 'string' || csrfToken.length < 32) {
            // Treat a malformed response as a protocol failure, not proof that
            // the user's authenticated session has expired.
            return
          }

          await authStorage.setCsrfToken(csrfToken)

          try {
            const response = await api.get('/auth/me')
            if (response.data?.data) await authStorage.saveUser(response.data.data)
            if (isPublicRoute) router.replace('/home')
          } catch (error: any) {
            const status = error.response?.status
            if (status === 401 || status === 403) {
              await authStorage.clearSession()
              if (!isPublicRoute) router.replace('/login')
            }
            // Keep the route and cached in-memory profile on transient errors.
          }
          return
        }

        const token = await authStorage.getToken()
        if (!token) {
          if (!isPublicRoute) router.replace('/login')
          return
        }

        try {
          const response = await api.get('/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (response.data?.data) await authStorage.saveUser(response.data.data)
          if (isPublicRoute) router.replace('/home')
        } catch (error: any) {
          if (error.response?.status === 401 || error.response?.status === 403) {
            await authStorage.clearSession()
            if (!isPublicRoute) router.replace('/login')
          } else if (isPublicRoute) {
            router.replace('/home')
          }
        }
      } catch {
        if (!isPublicRoute) router.replace('/login')
      } finally {
        setCheckingSession(false)
      }
    }

    void restoreSession()
  }, [navigationState?.key, router, segments])

  return (
    <View style={styles.container}>
      <Stack screenOptions={{ headerShown: false }} />

      {checkingSession && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#1a7a3c" />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    zIndex: 1000,
  },
})


export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>
  )
}
