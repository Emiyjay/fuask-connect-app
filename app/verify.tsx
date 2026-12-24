import { useAppTheme } from '../context/ThemeContext'
import { useState } from 'react'
import { Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, View } from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import api from '../config/api'
import { authStorage } from '../utils/authStorage'
import Logo from '../components/Logo'
import AuthBackground from '../components/AuthBackground'

type Feedback = { type: 'success' | 'error' | 'info'; message: string } | null

export default function VerifyScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const params = useLocalSearchParams<{ email?: string }>()
  const [email, setEmail] = useState(params.email || '')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>(null)

  async function handleVerify() {
    if (loading || resending) return
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedOtp = otp.replace(/\\D/g, '')
    if (!normalizedEmail || normalizedOtp.length !== 6) {
      setFeedback({ type: 'error', message: 'Enter your email address and the complete 6-digit verification code.' })
      return
    }
    setLoading(true)
    setFeedback({ type: 'info', message: 'Verifying your code. Please keep this screen open.' })
    try {
      const response = await api.post('/auth/verify', { email: normalizedEmail, otp: normalizedOtp })
      const { token, data } = response.data || {}
      if (!token || !data) {
        throw new Error('The server did not return a valid login session. Please sign in.')
      }
      await authStorage.saveSession(token, data)
      setFeedback({ type: 'success', message: 'Email verified. Your account is ready. Signing you in…' })
      router.replace('/home')
    } catch (error: any) {
      const message = error.response?.data?.error || error.message || 'We could not verify your account. Check your connection and try again.'
      setFeedback({ type: 'error', message })
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (loading || resending) return
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail) {
      setFeedback({ type: 'error', message: 'Enter the email address you used to register.' })
      return
    }
    setResending(true)
    setFeedback({ type: 'info', message: 'Requesting a new verification code…' })
    try {
      const response = await api.post('/auth/resend-otp', { email: normalizedEmail })
      setFeedback({ type: 'info', message: response.data?.message || 'If an unverified account exists, a new code may be sent. Check your inbox and spam folder; if it does not arrive, try again later.' })
    } catch (error: any) {
      setFeedback({ type: 'error', message: error.response?.data?.error || 'We could not request a new code. Check your connection and try again.' })
    } finally {
      setResending(false)
    }
  }

  const busy = loading || resending

  return (
    <AuthBackground>
      <Logo />
      <Text style={styles.title}>Verify Your Email</Text>
      <Text style={styles.subtitle}>Enter the 6-digit code sent to your email. You can return to sign in after verification if automatic sign-in is interrupted.</Text>
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        value={email}
        onChangeText={value => { setEmail(value); setFeedback(null) }}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        editable={!busy}
      />
      <TextInput
        style={styles.input}
        placeholder="6-digit code"
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        value={otp}
        onChangeText={value => { setOtp(value.replace(/\\D/g, '').slice(0, 6)); setFeedback(null) }}
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        editable={!busy}
      />
      {feedback && (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.feedback, feedback.type === 'error' ? styles.errorFeedback : feedback.type === 'success' ? styles.successFeedback : styles.infoFeedback]}>
          <Text style={[styles.feedbackText, feedback.type === 'error' ? styles.errorFeedbackText : feedback.type === 'success' ? styles.successFeedbackText : styles.infoFeedbackText]}>{feedback.message}</Text>
        </View>
      )}
      <TouchableOpacity style={[styles.button, busy && styles.buttonDisabled]} onPress={handleVerify} disabled={busy} accessibilityState={{ disabled: busy, busy: loading }}>
        {loading ? <><ActivityIndicator color="#fff" /><Text style={styles.buttonText}> Verifying…</Text></> : <Text style={styles.buttonText}>Verify Email</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={handleResend} disabled={busy} style={[styles.secondaryButton, busy && styles.disabledLink]} accessibilityState={{ disabled: busy, busy: resending }}>
        <Text style={styles.resendText}>{resending ? 'Sending code…' : 'Didn’t get a code? Resend'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.replace('/login')} disabled={busy} style={styles.loginLink}>
        <Text style={styles.loginText}>Back to Login</Text>
      </TouchableOpacity>
    </AuthBackground>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 8, color: colors.text },
    subtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginBottom: 28, lineHeight: 20 },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 14,
      marginBottom: 16,
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.inputBackground,
    },
    feedback: { padding: 12, borderRadius: 8, marginBottom: 16, borderWidth: 1 },
    errorFeedback: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
    successFeedback: { backgroundColor: colors.successSoft, borderColor: colors.success },
    infoFeedback: { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
    feedbackText: { fontSize: 13, lineHeight: 19, fontWeight: '500' },
    errorFeedbackText: { color: colors.danger },
    successFeedbackText: { color: colors.success },
    infoFeedbackText: { color: colors.text },
    button: { backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
    buttonDisabled: { opacity: 0.6 },
    buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    secondaryButton: { marginTop: 20, alignItems: 'center', padding: 8 },
    disabledLink: { opacity: 0.5 },
    resendText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
    loginLink: { marginTop: 8, alignItems: 'center', padding: 8 },
    loginText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  })
}
