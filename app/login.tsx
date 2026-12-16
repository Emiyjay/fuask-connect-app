import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native'
import * as SecureStore from '../utils/storage'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import Logo from '../components/Logo'
import AuthBackground from '../components/AuthBackground'
import { useAppTheme } from '../context/ThemeContext'

const GREEN = '#1a7a3c'

export default function LoginScreen() {
  const router = useRouter()
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loginError, setLoginError] = useState('')

  async function handleLogin() {
    if (!identifier || !password) {
      Alert.alert('Missing info', 'Please enter your matric number and password')
      return
    }
    setLoginError('')
    setLoading(true)
    try {
      const response = await api.post('/auth/login', { identifier: identifier.trim(), password })
      const { token, data } = response.data
      if (!token || !data) throw new Error('The server response did not include a valid login session.')
      await SecureStore.setItemAsync('token', token)
      await SecureStore.setItemAsync('user', JSON.stringify(data))
      router.replace('/home')
    } catch (error: any) {
      console.error('LOGIN FLOW ERROR:', error)
      console.error('LOGIN RESPONSE:', error.response?.data)
      const message = error.response?.data?.error || error.message || 'Something went wrong. Check your connection.'
      setLoginError(message)
      Alert.alert('Login failed', message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthBackground>
      <Logo />
      <Text style={styles.title}>Login To FUASK Connect</Text>

      <TextInput
        style={styles.input}
        placeholder="Matric No."
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="characters"
      />

      <View style={styles.passwordWrapper}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
          <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#666" />
        </TouchableOpacity>
      </View>

      {loginError ? <Text accessibilityRole="alert" style={styles.errorText}>{loginError}</Text> : null}

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign In</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/verify')} style={styles.resendEntry}>
        <Text style={styles.resendEntryText}>Didn't receive a verification code? Resend OTP</Text>
      </TouchableOpacity>

      <Link href="/forgot-password" asChild>
        <TouchableOpacity>
          <Text style={styles.link}>Forgotten Password?</Text>
        </TouchableOpacity>
      </Link>

      <Link href="/register" asChild>
        <TouchableOpacity style={styles.outlineButton}>
          <Text style={styles.outlineButtonText}>Create New Account</Text>
        </TouchableOpacity>
      </Link>

      <View style={styles.footerLinks}>
        <Link href="/privacy" asChild>
          <TouchableOpacity>
            <Text style={styles.footerLink}>Privacy Policy</Text>
          </TouchableOpacity>
        </Link>
        <Text style={styles.footerDivider}>•</Text>
        <Link href="/terms" asChild>
          <TouchableOpacity>
            <Text style={styles.footerLink}>Terms of Service</Text>
          </TouchableOpacity>
        </Link>
      </View>
    </AuthBackground>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    title: { fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 28, color: colors.text },
    input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 16, backgroundColor: colors.surface, color: colors.text },
    passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginBottom: 16, backgroundColor: colors.surface },
    passwordInput: { flex: 1, padding: 14, fontSize: 16, color: colors.text },
    eyeButton: { paddingHorizontal: 12 },
    errorText: { color: colors.danger, textAlign: 'center', fontSize: 13, marginBottom: 10 },
    button: { backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 4 },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    link: { color: colors.primary, textAlign: 'center', marginTop: 18, fontSize: 14, fontWeight: '500' },
    resendEntry: { alignItems: 'center', marginTop: 14 },
    resendEntryText: { color: colors.primary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
    outlineButton: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 32, backgroundColor: colors.surface },
    outlineButtonText: { color: colors.primary, fontSize: 16, fontWeight: 'bold' },
    footerLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 40 },
    footerLink: { color: colors.textMuted, fontSize: 12, fontWeight: '500' },
    footerDivider: { color: colors.textMuted, fontSize: 12, marginHorizontal: 8 }
  })
}
