import { useAppTheme } from '../context/ThemeContext'
import PasswordStrengthMeter from '../components/PasswordStrengthMeter'
import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, ScrollView } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import Logo from '../components/Logo'
import AuthBackground from '../components/AuthBackground'
import { FUASK_FACULTIES } from '../data/fuask-academic-catalogue'

type PickerMode = 'faculty' | 'department' | null

function isValidEmailAddress(value: string): boolean {
  const email = value.trim()
  if (!email || email.length > 254 || /\\s/.test(email)) return false
  const parts = email.split('@')
  if (parts.length !== 2) return false
  const [local, domain] = parts
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_{|}~-]+$/.test(local)) return false
  const labels = domain.split('.')
  if (labels.length < 2 || labels.some(label => !label || label.length > 63 || !/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label))) return false
  return /^[A-Za-z]{2,63}$/.test(labels[labels.length - 1])
}

export default function RegisterScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [displayName, setDisplayName] = useState('')
  const [matricNumber, setMatricNumber] = useState('')
  const [facultyId, setFacultyId] = useState('')
  const [departmentName, setDepartmentName] = useState('')
  const [pickerMode, setPickerMode] = useState<PickerMode>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [feedback, setFeedback] = useState('')

  const selectedFaculty = FUASK_FACULTIES.find(item => item.id === facultyId)
  const selectedDepartment = selectedFaculty?.departments.find(item => item.name === departmentName)
  const pickerOptions = pickerMode === 'faculty'
    ? FUASK_FACULTIES.map(item => ({ label: item.name, value: item.id, disabled: false }))
    : (selectedFaculty?.departments ?? []).map(item => ({
        label: item.name,
        value: item.name,
        disabled: !item.matricFacultyCode || !item.matricDepartmentCode,
      }))

  async function handleRegister() {
    if (loading) return
    if (!displayName.trim() || !matricNumber.trim() || !facultyId || !departmentName || !email.trim() || !password) {
      setFeedback('Please complete all fields, including your faculty and department.')
      return
    }
    if (!isValidEmailAddress(email)) {
      setFeedback('Enter a valid email address, such as name@example.com.')
      return
    }
    if (!selectedDepartment?.matricFacultyCode || !selectedDepartment?.matricDepartmentCode) {
      setFeedback('The matriculation code for this programme has not yet been confirmed by the University. Please contact the Registry.')
      return
    }
    const matricParts = matricNumber.trim().toUpperCase().split('/')
    if (matricParts.length !== 5 || matricParts[1] !== selectedDepartment.matricFacultyCode || matricParts[2] !== selectedDepartment.matricDepartmentCode) {
      setFeedback('Your selected faculty and department do not match the matric number. Check your details and try again.')
      return
    }
    if (!agreedToTerms) {
      setFeedback('Please agree to the Privacy Policy and Terms of Service to continue.')
      return
    }
    setLoading(true)
    setFeedback('Creating your account. Please wait…')
    try {
      await api.post('/auth/register/student', {
        displayName: displayName.trim(),
        matricNumber: matricNumber.trim().toUpperCase(),
        email: email.trim().toLowerCase(),
        password,
      })
      setFeedback('Account created. Taking you to email verification…')
      router.push({ pathname: '/verify', params: { email: email.trim().toLowerCase() } })
    } catch (error: any) {
      const message = error.response?.data?.error || 'Something went wrong. Check your connection.'
      setFeedback(message)
    } finally {
      setLoading(false)
    }
  }

  function chooseOption(value: string) {
    if (pickerMode === 'faculty') {
      setFacultyId(value)
      setDepartmentName('')
    } else if (pickerMode === 'department') {
      setDepartmentName(value)
    }
    setPickerMode(null)
    setFeedback('')
  }

  return (
    <AuthBackground>
      <Logo />
      <Text style={styles.title}>Get Started With FUASK Connect</Text>
      <Text style={styles.subtitle}>Create an account to connect with other FUASK students, share ideas, and access the right information and materials.</Text>
      <Text style={styles.sectionLabel}>Kindly Fill In Your School Details</Text>
      <TextInput style={styles.input} placeholder="Full name" value={displayName} onChangeText={value => { setDisplayName(value); setFeedback('') }} editable={!loading} />
      <TextInput style={styles.input} placeholder="Matric number" value={matricNumber} onChangeText={value => { setMatricNumber(value); setFeedback('') }} editable={!loading} autoCapitalize="characters" />
      <TouchableOpacity style={styles.selectInput} onPress={() => setPickerMode('faculty')} disabled={loading}>
        <Text style={facultyId ? styles.selectValue : styles.selectPlaceholder}>{selectedFaculty?.name ?? 'Select faculty'}</Text>
        <Ionicons name="chevron-down" size={19} color={colors.textMuted} />
      </TouchableOpacity>
      <TouchableOpacity style={[styles.selectInput, !facultyId && styles.selectDisabled]} onPress={() => setPickerMode('department')} disabled={loading || !facultyId}>
        <Text style={departmentName ? styles.selectValue : styles.selectPlaceholder}>{departmentName || 'Select department'}</Text>
        <Ionicons name="chevron-down" size={19} color={colors.textMuted} />
      </TouchableOpacity>
      <Text style={styles.catalogueHint}>Programmes without a confirmed FUASK matriculation code are shown in the list but cannot be selected for account verification yet.</Text>
      <Text style={styles.transferNote}>Transfer students: create your FUASK Connect account after your FUASK admission is completed and your FUASK matriculation number has been issued.</Text>
      <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={value => { setEmail(value); setFeedback('') }} editable={!loading} autoCapitalize="none" keyboardType="email-address" />
      <View style={styles.passwordWrapper}>
        <TextInput style={styles.passwordInput} placeholder="Create password" value={password} onChangeText={value => { setPassword(value); setFeedback('') }} secureTextEntry={!showPassword} editable={!loading} />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton} disabled={loading}>
          <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#666" />
        </TouchableOpacity>
      </View>
      <PasswordStrengthMeter password={password} />
      <Text style={styles.hint}>Use at least 8 characters, including uppercase, lowercase, a number, and a symbol.</Text>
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

      <Modal visible={pickerMode !== null} transparent animationType="slide" onRequestClose={() => setPickerMode(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{pickerMode === 'faculty' ? 'Select faculty' : 'Select department'}</Text>
              <TouchableOpacity onPress={() => setPickerMode(null)} accessibilityLabel="Close selection">
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {pickerOptions.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.optionRow, option.disabled && styles.optionDisabled]}
                  onPress={() => !option.disabled && chooseOption(option.value)}
                  disabled={option.disabled}
                >
                  <Text style={[styles.optionText, option.disabled && styles.optionTextDisabled]}>{option.label}</Text>
                  {option.disabled
                    ? <Text style={styles.pendingLabel}>Matric code pending</Text>
                    : <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AuthBackground>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 8, color: colors.text },
    subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 24, lineHeight: 20 },
    sectionLabel: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 12 },
    input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 16, backgroundColor: colors.surface, color: colors.text },
    selectInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, marginBottom: 16, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    selectValue: { color: colors.text, fontSize: 16, flex: 1 },
    selectPlaceholder: { color: colors.textMuted, fontSize: 16, flex: 1 },
    selectDisabled: { opacity: 0.55 },
    catalogueHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: -8, marginBottom: 12 },
    transferNote: { color: colors.textMuted, fontSize: 12, lineHeight: 18, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginBottom: 16, backgroundColor: colors.surfaceAlt },
    passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginBottom: 6, backgroundColor: colors.surface },
    passwordInput: { flex: 1, padding: 14, fontSize: 16, color: colors.text },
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
    checkboxLink: { color: colors.primary, fontWeight: '600' },
    modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
    modalSheet: { maxHeight: '78%', backgroundColor: colors.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 20 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
    modalTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
    optionRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 10 },
    optionDisabled: { opacity: 0.65 },
    optionText: { color: colors.text, fontSize: 14, flex: 1, paddingRight: 8 },
    optionTextDisabled: { color: colors.textMuted },
    pendingLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '600' },
  })
}
