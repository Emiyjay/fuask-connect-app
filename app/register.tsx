import { useAppTheme } from '../context/ThemeContext'
import PasswordStrengthMeter from '../components/PasswordStrengthMeter'
import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import Logo from '../components/Logo'
import AuthBackground from '../components/AuthBackground'


export default function RegisterScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [displayName, setDisplayName] = useState('')
  const [matricNumber, setMatricNumber] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function handleRegister() {
    if (loading) return
    if (!displayName || !matricNumber || !email || !password) {
      setFeedback('Please complete all fields before creating your account.')
      return
    }
    if (!agreedToTerms) {
      setFeedback('Please agree to the Privacy Policy and Terms of Service to continue.')
      return
    }
    setLoading(true)
    setFeedback('Creating your account. Please wait…')
    try {
      await api.post('/auth/register/student', { displayName, matricNumber, email, password })
      setFeedback('Account created. Taking you to email verification…')
      router.push({ pathname: '/verify', params: { email: email.trim().toLowerCase() } })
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
      <Text style={styles.title}>Get Started With FUASK Connect</Text>
      <Text style={styles.subtitle}>Create an account to connect with other FUASK students, share ideas, and access the right information and materials.</Text>
      <Text style={styles.sectionLabel}>Kindly Fill In Your School Details</Text>
      <TextInput style={styles.input} placeholder="Full name" value={displayName} onChangeText={value => { setDisplayName(value); setFeedback('') }} editable={!loading} />
      <TextInput style={styles.input} placeholder="Matric number" value={matricNumber} onChangeText={value => { setMatricNumber(value); setFeedback('') }} editable={!loading} autoCapitalize="characters" />
      <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={value => { setEmail(value); setFeedback('') }} editable={!loading} autoCapitalize="none" keyboardType="email-address" />
      <View style={styles.passwordWrapper}>
        <TextInput style={styles.passwordInput} placeholder="Create password" value={password} onChangeText={value => { setPassword(value); setFeedback('') }} secureTextEntry={!showPassword} editable={!loading} />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton} disabled={loading}>
          <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#666" />
        </TouchableOpacity>
      </View>
      <PasswordStrengthMeter password={password} />
      <Text style={styles.hint}>Contain not less than 8 characters, having uppercase, lowercase, number, and symbol</Text>
      <View style={styles.checkboxRow}>
        <TouchableOpacity style={styles.checkbox} onPress={() => setAgreedToTerms(!agreedToTerms)} disabled={loading}>
          {agreedToTerms && <View style={styles.checkboxInner} />}
        </TouchableOpacity>
        <Text style={styles.checkboxText}>
          I agree to the{' '}
          <Link href="/privacy" asChild><Text style={styles.checkboxLink}>Privacy Policy</Text></Link>
          {' '}and{' '}
          <Link href="/terms" asChild><Text style={styles.checkboxLink}>Terms of Service</Text></Link>
        </Text>
      </View>
      {!!feedback && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text>}
      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? <><ActivityIndicator color="#fff" /><Text style={styles.buttonText}> Creating account…</Text></> : <Text style={styles.buttonText}>Sign Up</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.push({ pathname: '/verify', params: { email: email.trim().toLowerCase() } })} style={styles.resendEntry} disabled={loading}>
        <Text style={styles.resendEntryText}>Already registered but didn&apos;t get a code? Resend OTP</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.replace('/login')} style={styles.backRow} disabled={loading}>
        <Text style={styles.backText}>Already have an account? <Text style={styles.backLink}>Log In</Text></Text>
      </TouchableOpacity>
    </AuthBackground>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 8, color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 24, lineHeight: 20 },
  sectionLabel: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 16, backgroundColor: colors.surface },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginBottom: 6, backgroundColor: colors.surface },
  passwordInput: { flex: 1, padding: 14, fontSize: 16 },
  eyeButton: { paddingHorizontal: 12 },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: 24 },
  feedback: { color: colors.text, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13, lineHeight: 19 },
  button: { backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  resendEntry: { marginTop: 18, alignItems: 'center' },
  resendEntryText: { color: colors.primary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  backRow: { marginTop: 20, alignItems: 'center' },
  backText: { color: colors.textMuted, fontSize: 14 },
  backLink: { color: colors.primary, fontWeight: 'bold' },
  checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: colors.primary, marginRight: 10, marginTop: 2, alignItems: 'center', justifyContent: 'center' },
  checkboxInner: { width: 12, height: 12, borderRadius: 2, backgroundColor: colors.primary },
  checkboxText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  checkboxLink: { color: colors.primary, fontWeight: '600' }
  })
}
