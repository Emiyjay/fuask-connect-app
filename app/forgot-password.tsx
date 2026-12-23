import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import Logo from '../components/Logo'
import AuthBackground from '../components/AuthBackground'

const GREEN = '#1a7a3c'

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const [step, setStep] = useState<'request' | 'reset'>('request')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function handleRequestCode() {
    if (loading) return
    if (!email) {
      setFeedback('Enter your email address first.')
      return
    }
    setLoading(true)
    setFeedback('Sending your password reset request…')
    try {
      const response = await api.post('/auth/forgot-password', { email })
      setFeedback(response.data?.message || 'If that email is registered, a reset code may be sent. Check your inbox and spam folder; if it does not arrive, try again later.')
      setStep('reset')
    } catch (error: any) {
      setFeedback(error.response?.data?.error || 'We could not request a reset code. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword() {
    if (loading) return
    if (!otp || !newPassword) {
      setFeedback('Enter the 6-digit code and your new password.')
      return
    }
    setLoading(true)
    setFeedback('Resetting your password…')
    try {
      await api.post('/auth/reset-password', { email, otp, newPassword })
      setFeedback('Password reset successful. Taking you to login…')
      router.replace('/login')
    } catch (error: any) {
      setFeedback(error.response?.data?.error || 'Password reset failed. Check your code and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthBackground>
      <Logo />
      <Text style={styles.title}>Reset Password</Text>

      {step === 'request' ? (
        <>
          <Text style={styles.subtitle}>Enter your email to receive a reset code</Text>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={value => { setEmail(value); setFeedback('') }}
            editable={!loading}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TouchableOpacity style={styles.button} onPress={handleRequestCode} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send Reset Code</Text>}
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.subtitle}>Enter the code and your new password</Text>
          <TextInput
            style={styles.input}
            placeholder="6-digit code"
            value={otp}
            onChangeText={value => { setOtp(value); setFeedback('') }}
            editable={!loading}
            keyboardType="number-pad"
            maxLength={6}
          />
          <View style={styles.passwordWrapper}>
            <TextInput
              style={styles.passwordInput}
              placeholder="New password"
              value={newPassword}
              onChangeText={value => { setNewPassword(value); setFeedback('') }}
              editable={!loading}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
              <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#666" />
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>Contain not less than 8 characters, having uppercase, lowercase, number, and symbol</Text>
          <TouchableOpacity style={styles.button} onPress={handleResetPassword} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Reset Password</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={handleRequestCode} disabled={loading}>
            <Text style={styles.secondaryButtonText}>{loading ? 'Working…' : 'Didn’t receive a code? Resend'}</Text>
          </TouchableOpacity>
        </>
      )}

      {!!feedback && <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.feedback}><Text style={styles.feedbackText}>{feedback}</Text></View>}

      <TouchableOpacity onPress={() => router.back()} style={styles.backRow} disabled={loading}>
        <Text style={styles.backText}>Back to <Text style={styles.backLink}>Log In</Text></Text>
      </TouchableOpacity>
    </AuthBackground>
  )
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 8, color: '#222' },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 28 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 16, backgroundColor: '#fff' },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ccc', borderRadius: 8, marginBottom: 6, backgroundColor: '#fff' },
  passwordInput: { flex: 1, padding: 14, fontSize: 16 },
  eyeButton: { paddingHorizontal: 12 },
  hint: { fontSize: 12, color: '#888', marginBottom: 16 },
  feedback: { backgroundColor: '#eef4ff', borderWidth: 1, borderColor: '#b7c9ed', borderRadius: 8, padding: 12, marginTop: 16 },
  feedbackText: { color: '#263238', fontSize: 13, lineHeight: 19 },
  button: { backgroundColor: GREEN, borderRadius: 8, padding: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  secondaryButton: { alignItems: 'center', padding: 12, marginTop: 8 },
  secondaryButtonText: { color: GREEN, fontSize: 14, fontWeight: '600' },
  backRow: { marginTop: 20, alignItems: 'center' },
  backText: { color: '#666', fontSize: 14 },
  backLink: { color: GREEN, fontWeight: 'bold' }
})
