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
import PWAInstallPrompt from '../components/PWAInstallPrompt'
import { ThemeProvider, useAppTheme } from '../context/ThemeContext'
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
  const { colors } = useAppTheme()
  const router = useRouter()
  const segments = useSegments()
  const navigationState = useRootNavigationState()
  const [checkingSession, setCheckingSession] = useState(true)
  const checkedRef = useRef(false)

  // Never let session restoration permanently cover public web routes.
  useEffect(() => {
    if (!checkingSession) return
    const timeout = setTimeout(() => setCheckingSession(false), 12000)
    return () => clearTimeout(timeout)
  }, [checkingSession])

  useEffect(() => {
    if (!navigationState?.key || checkedRef.current || segments.length < 1) {
      return
    }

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

          if (response.data?.data) {
            await authStorage.saveUser(response.data.data)
          }

          if (isPublicRoute) router.replace('/home')
        } catch (error: any) {
          if (
            error.response?.status === 401 ||
            error.response?.status === 403
          ) {
            await authStorage.clearSession()
            if (!isPublicRoute) router.replace('/login')
          } else if (isPublicRoute) {
            // Keep a previously issued session during temporary network outages.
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
      <Stack screenOptions={{ headerShown: false, title: 'FUASK Connect' }} />

      {checkingSession && (
        <View style={[styles.loadingOverlay, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
      <PWAInstallPrompt />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
})


export default function RootLayout() {
  useEffect(() => {
    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator
    ) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }
  }, [])

  return (
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>
  )
}
