import 'react-native-get-random-values'
import { useEffect, useRef } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
} from 'expo-router'
import api from '../config/api'
import PWAInstallPrompt from '../components/PWAInstallPrompt'
import { ThemeProvider } from '../context/ThemeContext'
import { authStorage } from '../utils/authStorage'

const PUBLIC_ROUTES = new Set([
  'index', 'landing', 'get-started', 'login', 'register', 'verify',
  'forgot-password', 'privacy', 'terms', 'about',
])

function RootNavigator() {
  const router = useRouter()
  const segments = useSegments()
  const navigationState = useRootNavigationState()
  // Session restoration runs in the background; it must not cover the app.
  const checkedRef = useRef(false)

  useEffect(() => {
    if (!navigationState?.key || checkedRef.current || segments.length < 1) return
    checkedRef.current = true

    async function restoreSession() {
      const firstRoute = segments[0]
      const isPublicRoute = PUBLIC_ROUTES.has(firstRoute)

      try {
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
            // Keep a previously issued session during temporary network outages.
            router.replace('/home')
          }
        }
      } catch {
        if (!isPublicRoute) router.replace('/login')
      }
    }

    void restoreSession()
  }, [navigationState?.key, router, segments])

  return (
    <View style={styles.container}>
      <Stack screenOptions={{ headerShown: false, title: 'FUASK Connect' }} />
      <PWAInstallPrompt />
    </View>
  )
}

const styles = StyleSheet.create({ container: { flex: 1 } })

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return
    // Retire the old cache-first worker until a versioned worker is introduced.
    void (async () => {
      try {
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations()
          await Promise.all(registrations.map((registration) => registration.unregister()))
        }
        if ('caches' in window) {
          const keys = await window.caches.keys()
          await Promise.all(keys.map((key) => window.caches.delete(key)))
        }
      } catch {
        // App rendering must not depend on browser storage/cache permissions.
      }
    })()
  }, [])

  return <ThemeProvider><RootNavigator /></ThemeProvider>
}
