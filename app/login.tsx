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
    const normalizedIdentifier = identifier.trim()
    if (!normalizedIdentifier || !password) {
      setFeedback('Enter your matric number or email address and password.')
      return
    }

    setLoading(true)
    setFeedback('Signing you in securely…')
    try {
      const response = await api.post('/auth/login', {
        identifier: normalizedIdentifier,
        password,
      })
      const { token, data } = response.data
      if (!token || !data) {
        throw new Error('The server did not return a valid login session. Please try again.')
      }
      await authStorage.saveSession(token, data)
      setFeedback('Login successful. Opening your dashboard…')
      router.replace('/home')
    } catch (error: any) {
      const message = error.response?.data?.error ||
        error.message ||
        'Unable to sign in. Check your internet connection and try again.'
      setFeedback(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthBackground>
      <View style={styles.container}>
        <Logo />
        <Text style={styles.eyebrow}>YOUR CAMPUS, CONNECTED</Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>
          Sign in to continue to your FUASK Connect account.
        </Text>

        <View style={styles.form}>
          <Text style={styles.fieldLabel}>Matric number or email</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="person-outline" size={19} color={colors.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="Enter matric number or email"
              placeholderTextColor={colors.textMuted}
              value={identifier}
              onChangeText={value => { setIdentifier(value); setFeedback('') }}
              editable={!loading}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              returnKeyType="next"
              accessibilityLabel="Matric number or email address"
            />
          </View>

          <Text style={styles.fieldLabel}>Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={19} color={colors.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={value => { setPassword(value); setFeedback('') }}
              secureTextEntry={!showPassword}
              editable={!loading}
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
              accessibilityLabel="Password"
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeButton}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={21} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Link href="/forgot-password" asChild>
            <TouchableOpacity disabled={loading} style={styles.forgotButton}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>
          </Link>

          {!!feedback && (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={styles.feedback}
            >
              {feedback}
            </Text>
          )}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
            accessibilityRole="button"
          >
            {loading
              ? <><ActivityIndicator color="#fff" /><Text style={styles.buttonText}> Signing in…</Text></>
              : <Text style={styles.buttonText}>Sign In</Text>}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/verify')}
          style={styles.resendEntry}
          disabled={loading}
        >
          <Text style={styles.resendEntryText}>Didn’t receive a verification code? Resend OTP</Text>
        </TouchableOpacity>

        <View style={styles.createAccountRow}>
          <Text style={styles.createAccountPrompt}>New to FUASK Connect?</Text>
          <Link href="/register" asChild>
            <TouchableOpacity disabled={loading}>
              <Text style={styles.createAccountLink}>Create an account</Text>
            </TouchableOpacity>
          </Link>
        </View>

        <View style={styles.footerLinks}>
          <Link href="/privacy" asChild>
            <TouchableOpacity><Text style={styles.footerLink}>Privacy Policy</Text></TouchableOpacity>
          </Link>
          <Text style={styles.footerDivider}>•</Text>
          <Link href="/terms" asChild>
            <TouchableOpacity><Text style={styles.footerLink}>Terms of Service</Text></TouchableOpacity>
          </Link>
        </View>
      </View>
    </AuthBackground>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { width: '100%', maxWidth: 460, alignSelf: 'center' },
    eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, textAlign: 'center', marginTop: 12, marginBottom: 9 },
    title: { fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 8, color: colors.text },
    subtitle: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 28, color: colors.textMuted },
    form: { width: '100%' },
    fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 8 },
    inputWrapper: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, marginBottom: 18, backgroundColor: colors.surface },
    input: { flex: 1, minWidth: 0, paddingVertical: 14, fontSize: 15, color: colors.text, outlineStyle: 'none' as any },
    eyeButton: { padding: 5 },
    forgotButton: { alignSelf: 'flex-end', marginTop: -7, marginBottom: 18, paddingVertical: 4 },
    forgotText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
    feedback: { color: colors.text, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: 9, padding: 12, marginBottom: 16, fontSize: 13, lineHeight: 19 },
    button: { minHeight: 52, backgroundColor: colors.primary, borderRadius: 10, padding: 15, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
    buttonDisabled: { opacity: 0.7 },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    resendEntry: { alignItems: 'center', marginTop: 20, paddingVertical: 8 },
    resendEntryText: { color: colors.primary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
    createAccountRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginTop: 22 },
    createAccountPrompt: { color: colors.textMuted, fontSize: 13 },
    createAccountLink: { color: colors.primary, fontSize: 13, fontWeight: '800' },
    footerLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 34, paddingBottom: 8 },
    footerLink: { color: colors.textMuted, fontSize: 12, fontWeight: '500' },
    footerDivider: { color: colors.textMuted, fontSize: 12, marginHorizontal: 9 },
  })
}
