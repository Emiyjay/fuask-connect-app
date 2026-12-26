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

type AdmissionType = 'UTME' | 'DIRECT_ENTRY' | 'TRANSFER'
type PickerMode = 'year' | 'faculty' | 'department' | 'admission' | null

function isValidEmailAddress(value: string): boolean {
  const email = value.trim()
  if (!email || email.length > 254 || /\s/.test(email)) return false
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
  const [serialNumber, setSerialNumber] = useState('')
  const [admissionType, setAdmissionType] = useState<AdmissionType>('UTME')
  const [enrollmentYear, setEnrollmentYear] = useState(String(new Date().getFullYear()))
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
  const canGenerateSelectedFormat = !!selectedDepartment?.matricFacultyCode &&
    !!selectedDepartment?.matricDepartmentCode &&
    (admissionType !== 'DIRECT_ENTRY' || selectedDepartment.directEntryFormatConfirmed === true)
  const generatedMatricNumber = admissionType !== 'TRANSFER' && canGenerateSelectedFormat &&
    /^[0-9]{4}$/.test(serialNumber) && Number(serialNumber) > 0 && enrollmentYear
    ? `FUAS/${selectedDepartment!.matricFacultyCode}/${selectedDepartment!.matricDepartmentCode}/${enrollmentYear.slice(-2)}${admissionType === 'DIRECT_ENTRY' ? '/DE' : ''}/${serialNumber}`
    : ''
  const admissionTypeLabel = admissionType === 'UTME' ? 'UTME' : admissionType === 'DIRECT_ENTRY' ? 'Direct Entry' : 'Transfer'
  const currentYear = new Date().getFullYear()
  const lastAdmissionYear = currentYear
  const pickerOptions = pickerMode === 'admission'
    ? [
      { label: 'UTME', value: 'UTME', disabled: false },
      { label: 'Direct Entry', value: 'DIRECT_ENTRY', disabled: false },
      { label: 'Transfer student', value: 'TRANSFER', disabled: false },
    ]
    : pickerMode === 'year'
    ? Array.from({ length: lastAdmissionYear - 2025 + 1 }, (_, index) => 2025 + index).map(year => ({ label: String(year), value: String(year), disabled: false }))
    : pickerMode === 'faculty'
      ? FUASK_FACULTIES.map(item => ({ label: item.name, value: item.id, disabled: false }))
      : (selectedFaculty?.departments ?? []).map(item => ({
        label: item.name,
        value: item.name,
        disabled: !item.matricFacultyCode || !item.matricDepartmentCode,
      }))

  async function handleRegister() {
    if (loading) return
    if (!displayName.trim() || !enrollmentYear || !facultyId || !departmentName || !email.trim() || !password) {
      setFeedback('Please complete all fields, including your faculty and department.')
      return
    }
    if (admissionType === 'TRANSFER') {
      setFeedback('FUASK issues a new matriculation number to transfer students. The Registry format for transfer admissions has not yet been confirmed, so registration is temporarily unavailable for this category. Please contact the Registry rather than guessing a serial number or format.')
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
    if (admissionType === 'DIRECT_ENTRY' && !selectedDepartment.directEntryFormatConfirmed) {
      setFeedback('The Direct Entry matriculation format for this department has not yet been confirmed by the University. Please contact the Registry.')
      return
    }
    if (!/^[0-9]{4}$/.test(serialNumber) || Number(serialNumber) === 0 || !generatedMatricNumber) {
      setFeedback('Enter a valid four-digit serial number. 0000 is not allowed.')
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
        serialNumber: serialNumber.trim(),
        enrollmentYear: Number(enrollmentYear),
        facultyCode: selectedDepartment.matricFacultyCode,
        deptCode: selectedDepartment.matricDepartmentCode,
        admissionType,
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
    if (pickerMode === 'year') {
      setEnrollmentYear(value)
    } else if (pickerMode === 'admission') {
      setAdmissionType(value as AdmissionType)
      setSerialNumber('')
    } else if (pickerMode === 'faculty') {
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
      <TouchableOpacity style={styles.selectInput} onPress={() => setPickerMode('admission')} disabled={loading}>
        <Text style={styles.selectValue}>Admission category: {admissionTypeLabel}</Text>
        <Ionicons name="chevron-down" size={19} color={colors.textMuted} />
      </TouchableOpacity>
      <TextInput style={styles.input} placeholder={admissionType === 'TRANSFER' ? 'Serial assigned by the Registry' : '4-digit matriculation serial (e.g. 0002)'} value={serialNumber} onChangeText={value => { setSerialNumber(value.replace(/[^0-9]/g, '').slice(0, 4)); setFeedback('') }} editable={!loading && admissionType !== 'TRANSFER'} keyboardType="number-pad" maxLength={4} />
      <Text style={styles.serialHint}>{admissionType === 'TRANSFER' ? 'Transfer students receive a new FUASK matriculation number. Do not invent a serial; the official transfer format is awaiting confirmation.' : 'Enter only the four numeric serial digits. FUASK Connect inserts only the faculty, department, year and admission-category segments confirmed for your selection. Keep leading zeros (for example, 0002).'}</Text>
      <TouchableOpacity style={styles.selectInput} onPress={() => setPickerMode('year')} disabled={loading}>
        <Text style={styles.selectValue}>Admission year: {enrollmentYear}</Text>
        <Ionicons name="chevron-down" size={19} color={colors.textMuted} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.selectInput} onPress={() => setPickerMode('faculty')} disabled={loading}>
        <Text style={facultyId ? styles.selectValue : styles.selectPlaceholder}>{selectedFaculty?.name ?? 'Select faculty'}</Text>
        <Ionicons name="chevron-down" size={19} color={colors.textMuted} />
      </TouchableOpacity>
      <TouchableOpacity style={[styles.selectInput, !facultyId && styles.selectDisabled]} onPress={() => setPickerMode('department')} disabled={loading || !facultyId}>
        <Text style={departmentName ? styles.selectValue : styles.selectPlaceholder}>{departmentName || 'Select department'}</Text>
        <Ionicons name="chevron-down" size={19} color={colors.textMuted} />
      </TouchableOpacity>
      <View style={styles.matricPreview}>
        <Text style={styles.catalogueHint}>YOUR GENERATED MATRIC NUMBER</Text>
        <Text style={styles.matricPreviewValue}>{generatedMatricNumber || (admissionType === 'TRANSFER' ? 'Transfer matriculation format awaiting Registry confirmation' : admissionType === 'DIRECT_ENTRY' && selectedDepartment && !selectedDepartment.directEntryFormatConfirmed ? 'Direct Entry format not yet confirmed for this department' : 'Select a confirmed department and enter the four-digit serial portion')}</Text>
      </View>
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

      <Modal visible={pickerMode !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setPickerMode(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{pickerMode === 'year' ? 'Select admission year' : pickerMode === 'faculty' ? 'Select faculty' : pickerMode === 'admission' ? 'Select admission category' : 'Select department'}</Text>
              <TouchableOpacity onPress={() => setPickerMode(null)} accessibilityLabel="Close selection">
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.optionList} contentContainerStyle={styles.optionListContent} keyboardShouldPersistTaps="handled">
              {pickerOptions.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.optionRow, option.disabled && styles.optionDisabled]}
                  onPress={() => !option.disabled && chooseOption(option.value)}
                  disabled={option.disabled}
                >
                  <Text style={[styles.optionText, option.disabled && styles.optionTextDisabled]}>{option.label}</Text>
                  {!option.disabled && <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />}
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
    serialHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: -10, marginBottom: 14 },
    matricPreview: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 16, backgroundColor: colors.surfaceAlt },
    matricPreviewValue: { color: colors.text, fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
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
    modalBackdrop: { flex: 1, width: '100%', backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 16 },
    modalSheet: { width: '100%', maxWidth: 480, maxHeight: '80%', backgroundColor: colors.surface, borderRadius: 16, padding: 16, overflow: 'hidden', alignSelf: 'center', flexShrink: 1 },
    optionList: { flexGrow: 0, flexShrink: 1, width: '100%', minHeight: 0 },
    optionListContent: { paddingBottom: 6 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', paddingBottom: 14, marginBottom: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
    modalTitle: { color: colors.text, fontSize: 18, fontWeight: '700', flex: 1, minWidth: 0, paddingRight: 12 },
    optionRow: { minHeight: 52, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 10 },
    optionDisabled: { opacity: 0.65 },
    optionText: { color: colors.text, fontSize: 14, flex: 1, minWidth: 0, paddingRight: 8, flexWrap: 'wrap' },
    optionTextDisabled: { color: colors.textMuted },
  })
}
