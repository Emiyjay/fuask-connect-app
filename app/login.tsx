import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import { authStorage } from '../utils/authStorage'
import Logo from '../components/Logo'
import AuthBackground from '../components/AuthBackground'

const GREEN = '#1a7a3c'

export default function LoginScreen() {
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

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '600', textAlign: 'center', marginBottom: 28, color: '#222' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 16, backgroundColor: '#fff' },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ccc', borderRadius: 8, marginBottom: 16, backgroundColor: '#fff' },
  passwordInput: { flex: 1, padding: 14, fontSize: 16 },
  eyeButton: { paddingHorizontal: 12 },
  feedback: { color: '#263238', backgroundColor: '#eef4ff', borderWidth: 1, borderColor: '#b7c9ed', borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13, lineHeight: 19 },
  button: { backgroundColor: GREEN, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  link: { color: GREEN, textAlign: 'center', marginTop: 18, fontSize: 14, fontWeight: '500' },
  resendEntry: { alignItems: 'center', marginTop: 14 },
  resendEntryText: { color: GREEN, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  outlineButton: { borderWidth: 1.5, borderColor: GREEN, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 32, backgroundColor: '#fff' },
  outlineButtonText: { color: GREEN, fontSize: 16, fontWeight: 'bold' },
  footerLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 40 },
  footerLink: { color: '#888', fontSize: 12, fontWeight: '500' },
  footerDivider: { color: '#ccc', fontSize: 12, marginHorizontal: 8 }
})
