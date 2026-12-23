import 'react-native-get-random-values'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
} from 'expo-router'
import api from '../config/api'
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
  const router = useRouter()
  const segments = useSegments()
  const navigationState = useRootNavigationState()
  const { colors, isDark } = useAppTheme()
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.background} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />

      {checkingSession && (
        <View style={[styles.loadingOverlay, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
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
