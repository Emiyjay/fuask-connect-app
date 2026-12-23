import { useAppTheme } from '../context/ThemeContext'
import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import { authStorage } from '../utils/authStorage'
import Logo from '../components/Logo'
import AuthBackground from '../components/AuthBackground'


export default function LoginScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function handleLogin() {
    if (loading) return
    if (!identifier || !password) {
      setFeedback('Enter your matric number or email address and password.')
      return
    }
    setLoading(true)
    setFeedback('Signing you in securely…')
    try {
      const response = await api.post('/auth/login', { identifier, password })
      const { token, data } = response.data
      if (!token || !data) throw new Error('The server did not return a valid login session. Please try again.')
      await authStorage.saveSession(token, data)
      setFeedback('Login successful. Opening your dashboard…')
      router.replace('/home')
    } catch (error: any) {
      const message = error.response?.data?.error || 'Something went wrong. Check your connection.'
      setFeedback(message)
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
        onChangeText={value => { setIdentifier(value); setFeedback('') }}
        editable={!loading}
        autoCapitalize="characters"
      />

      <View style={styles.passwordWrapper}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Password"
          value={password}
          onChangeText={value => { setPassword(value); setFeedback('') }}
          secureTextEntry={!showPassword}
          editable={!loading}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
          <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#666" />
        </TouchableOpacity>
      </View>

      {!!feedback && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text>}

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? <><ActivityIndicator color="#fff" /><Text style={styles.buttonText}> Signing in…</Text></> : <Text style={styles.buttonText}>Sign In</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/verify')} style={styles.resendEntry}>
        <Text style={styles.resendEntryText}>Didn&apos;t receive a verification code? Resend OTP</Text>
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
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 16, backgroundColor: colors.surface },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginBottom: 16, backgroundColor: colors.surface },
  passwordInput: { flex: 1, padding: 14, fontSize: 16 },
  eyeButton: { paddingHorizontal: 12 },
  feedback: { color: colors.text, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13, lineHeight: 19 },
  button: { backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  link: { color: colors.primary, textAlign: 'center', marginTop: 18, fontSize: 14, fontWeight: '500' },
  resendEntry: { alignItems: 'center', marginTop: 14 },
  resendEntryText: { color: colors.primary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  outlineButton: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 32, backgroundColor: colors.surface },
  outlineButtonText: { color: colors.primary, fontSize: 16, fontWeight: 'bold' },
  footerLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  footerLink: { color: colors.textMuted, fontSize: 12, fontWeight: '500' },
  footerDivider: { color: '#ccc', fontSize: 12, marginHorizontal: 8 }
  })
}
