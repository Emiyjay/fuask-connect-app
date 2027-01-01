import { useCallback, useEffect, useState } from 'react'
import { View, Text, TextInput, Modal, Image, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../../config/api'
import { authStorage } from '../../utils/authStorage'
import { useAppTheme } from '../../context/ThemeContext'

const HIERARCHY_ORDER = ['school', 'faculty', 'department', 'cohort']

type UserData = {
  id: string
  displayName: string
  profileImageUrl: string | null
  email: string | null
  phoneNumber: string | null
  matricNumber: string | null
  department: string | null
  faculty: string | null
  facultyCode: string | null
  deptCode: string | null
  enrollmentYear: number | null
  programDuration: number | null
  admissionType: string | null
  role: string
  accountStatus: string
  isVerified: boolean
  level: string | null
  isGraduated: boolean
}

type GroupItem = {
  id: string
  name: string
  type: string
}

const SETTINGS_ROWS: { key: string; label: string; icon: string; route?: '/privacy' | '/notifications' | '/about' }[] = [
  { key: 'notifications', label: 'Notifications', icon: 'notifications-outline', route: '/notifications' },
  { key: 'privacy-security', label: 'Privacy and Security', icon: 'lock-closed-outline' },
  { key: 'appearance', label: 'Appearance', icon: 'color-palette-outline' },
  { key: 'ndpr', label: 'Data and NDPR Rights', icon: 'document-text-outline', route: '/privacy' },
  { key: 'about', label: 'About FUASK Connect', icon: 'information-circle-outline', route: '/about' },
]

const INSTITUTION_SERVICES = [
  { key: 'registration', title: 'Course registration', description: 'Register courses and track approval.', icon: 'book-outline', connected: false },
  { key: 'results', title: 'Results and GPA', description: 'View published results, GPA and CGPA.', icon: 'school-outline', connected: false },
  { key: 'fees', title: 'School fees', description: 'Payments, receipts and transaction history.', icon: 'card-outline', connected: false },
  { key: 'timetable', title: 'Timetable', description: 'View your academic timetable.', icon: 'calendar-outline', connected: true },
  { key: 'documents', title: 'Academic documents', description: 'Transcripts, letters and student documents.', icon: 'document-text-outline', connected: false },
  { key: 'support', title: 'Student support', description: 'Submit and track institutional requests.', icon: 'chatbubbles-outline', connected: false },
] as const

function maskValue(value: string | null | undefined, visible: boolean, email = false): string {
  if (!value) return 'Not provided'
  if (visible) return value
  if (email) {
    const [local = '', domain = ''] = value.split('@')
    return local.length > 1 ? `${local[0]}••••@${domain}` : '••••'
  }
  return value.length <= 4 ? '••••' : `••••••${value.slice(-4)}`
}

export default function ProfileScreen() {
  const router = useRouter()
  const { colors, preference, setPreference } = useAppTheme()
  const styles = createStyles(colors)
  const [user, setUser] = useState<UserData | null>(null)
  const [academicChain, setAcademicChain] = useState<GroupItem[]>([])
  const [showSensitive, setShowSensitive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [photoUploading, setPhotoUploading] = useState(false)
  const [deleteModalVisible, setDeleteModalVisible] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deletePhrase, setDeletePhrase] = useState('')
  const [deleting, setDeleting] = useState(false)

  const loadProfile = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) {
      router.replace('/login')
      return
    }
    try {
      const [profileResponse, groupsResponse] = await Promise.all([
        api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
        api.get('/groups/mine', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ])
      setUser(profileResponse.data?.data || null)
      const groups: GroupItem[] = groupsResponse?.data?.data || []
      const chain = HIERARCHY_ORDER
        .map((type) => groups.find((group) => group.type === type))
        .filter((group): group is GroupItem => Boolean(group))
      setAcademicChain(chain)
    } catch {
      const storedUser = await authStorage.getUser<UserData>()
      if (storedUser) setUser(storedUser)
      else Alert.alert('Profile unavailable', 'Your profile could not be loaded. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  function handleRowPress(row: (typeof SETTINGS_ROWS)[number]) {
    if (row.key === 'appearance') {
      Alert.alert('Appearance', 'Choose how FUASK Connect should look.', [
        { text: 'System default', onPress: () => { void setPreference('system') } },
        { text: 'Light', onPress: () => { void setPreference('light') } },
        { text: 'Dark', onPress: () => { void setPreference('dark') } },
        { text: 'Cancel', style: 'cancel' },
      ])
      return
    }
    if (row.route) {
      router.push(row.route as any)
    } else {
      router.push('/privacy')
    }
  }

  async function handlePhotoEdit() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!permission.granted) {
        Alert.alert('Photo permission required', 'Allow photo-library access to choose and crop your profile picture.')
        return
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      })
      if (result.canceled || !result.assets?.[0]) return

      const token = await authStorage.getToken()
      if (!token) {
        router.replace('/login')
        return
      }
      const asset = result.assets[0]
      const formData = new FormData()
      formData.append('avatar', {
        uri: asset.uri,
        name: asset.fileName || 'profile-photo.jpg',
        type: asset.mimeType || 'image/jpeg',
      } as any)

      setPhotoUploading(true)
      const response = await api.patch('/auth/profile-photo', formData, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const profileImageUrl = response.data?.data?.profileImageUrl
      if (typeof profileImageUrl === 'string' && profileImageUrl) {
        setUser((current) => current ? { ...current, profileImageUrl } : current)
      }
    } catch (error: any) {
      Alert.alert('Photo update failed', error?.response?.data?.error || 'Your profile photo could not be updated. Please try again.')
    } finally {
      setPhotoUploading(false)
    }
  }

  function handleServicePress(service: typeof INSTITUTION_SERVICES[number]) {
    if (service.key === 'timetable') {
      router.push('/timetable')
      return
    }
    Alert.alert(
      service.title,
      'This service is not yet connected to the university’s authoritative system. It will remain unavailable until the institution approves and completes the integration.'
    )
  }

  async function handleLogout() {
    const token = await authStorage.getToken()
    try {
      if (token) await api.post('/auth/logout', {}, { headers: { Authorization: `Bearer ${token}` } })
    } catch {
      // Always clear this device's session, even if the network is unavailable.
    } finally {
      await authStorage.clearSession()
      router.replace('/login')
    }
  }


  async function handleDeleteAccount() {
    if (!deletePassword || deletePhrase.trim().toUpperCase() !== 'DELETE') {
      Alert.alert('Confirmation required', 'Enter your password and type DELETE to confirm.')
      return
    }
    setDeleting(true)
    try {
      const token = await authStorage.getToken()
      if (!token) {
        Alert.alert('Session expired', 'Sign in again before deleting your account.')
        return
      }
      const response = await api.delete('/auth/account', {
        data: { password: deletePassword, confirmation: 'DELETE' },
        headers: { Authorization: `Bearer ${token}` },
      })
      const cleanupPending = Number(response.data?.uploadedAssetCleanupPending || 0)
      await authStorage.clearSession()
      setDeleteModalVisible(false)
      if (cleanupPending > 0) {
        Alert.alert(
          'Account deleted',
          'Your account data was deleted, but some uploaded files require administrator cleanup.',
          [{ text: 'OK', onPress: () => router.replace('/login') }]
        )
      } else {
        router.replace('/login')
      }
    } catch (error: any) {
      Alert.alert('Deletion unsuccessful', error?.response?.data?.error || 'Your account could not be deleted. Contact support before retrying.')
    } finally {
      setDeleting(false)
      setDeletePassword('')
      setDeletePhrase('')
    }
  }

  const isStudent = user?.role?.toLowerCase() === 'student'
  const initials = user?.displayName
    ? user.displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
    : '—'

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.pageHeader}>
        <Text style={styles.eyebrow}>{isStudent ? 'STUDENT ACCOUNT' : 'ACCOUNT PROFILE'}</Text>
        <Text style={styles.pageTitle}>My profile</Text>
        <Text style={styles.pageSubtitle}>Your identity, academic information and campus services.</Text>
      </View>

      <View style={styles.identityCard}>
        <View style={styles.identityTop}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatarCircle}>
              {user?.profileImageUrl ? (
                <Image source={{ uri: user.profileImageUrl }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Choose and crop profile photo"
              disabled={photoUploading}
              style={styles.avatarEditButton}
              onPress={handlePhotoEdit}
            >
              {photoUploading ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera-outline" size={15} color="#fff" />}
            </TouchableOpacity>
          </View>
          <View style={styles.identityHeading}>
            <Text style={styles.name}>{user?.displayName || (loading ? 'Loading profile…' : 'Profile unavailable')}</Text>
            <Text style={styles.identitySub}>{user?.faculty || 'Faculty not set'}</Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: user?.isVerified ? colors.success : colors.warning }]} />
              <Text style={styles.statusText}>{user?.isVerified ? 'Verified account' : 'Verification pending'}</Text>
            </View>
          </View>
        </View>
        <View style={styles.identityDivider} />
        <View style={styles.identityGrid}>
          <View style={styles.identityField}>
            <Text style={styles.fieldLabel}>DEPARTMENT</Text>
            <Text style={styles.fieldValue}>{user?.department || 'Not set'}</Text>
          </View>
          <View style={styles.identityField}>
            <Text style={styles.fieldLabel}>CURRENT LEVEL</Text>
            <Text style={styles.fieldValue}>{user?.level || 'Not set'}</Text>
          </View>
          <View style={styles.identityField}>
            <Text style={styles.fieldLabel}>ACCOUNT TYPE</Text>
            <Text style={styles.fieldValue}>{user?.role?.replace('_', ' ') || 'Student'}</Text>
          </View>
          <View style={styles.identityField}>
            <Text style={styles.fieldLabel}>ADMISSION YEAR</Text>
            <Text style={styles.fieldValue}>{user?.enrollmentYear || 'Not set'}</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>{isStudent ? 'Private student information' : 'Private contact information'}</Text>
          <Text style={styles.sectionSubtitle}>Hidden by default on this screen.</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={showSensitive ? 'Hide private information' : 'Reveal private information'}
          style={styles.revealButton}
          onPress={() => setShowSensitive((current) => !current)}
        >
          <Ionicons name={showSensitive ? 'eye-off-outline' : 'eye-outline'} size={17} color={colors.primary} />
          <Text style={styles.revealText}>{showSensitive ? 'Hide' : 'Reveal'}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.privateCard}>
{isStudent ? (
        <>
        <View style={styles.privateRow}>
          <View style={styles.privateIcon}><Ionicons name="id-card-outline" size={19} color={colors.primary} /></View>
          <View style={styles.privateText}>
            <Text style={styles.fieldLabel}>MATRICULATION NUMBER</Text>
            <Text style={styles.privateValue}>{maskValue(user?.matricNumber, showSensitive)}</Text>
          </View>
        </View>
        <View style={styles.privateDivider} />
        </>
        ) : null}
        <View style={styles.privateRow}>
          <View style={styles.privateIcon}><Ionicons name="mail-outline" size={19} color={colors.primary} /></View>
          <View style={styles.privateText}>
            <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
            <Text style={styles.privateValue}>{maskValue(user?.email, showSensitive, true)}</Text>
          </View>
        </View>
        <View style={styles.privateDivider} />
        <View style={styles.privateRow}>
          <View style={styles.privateIcon}><Ionicons name="call-outline" size={19} color={colors.primary} /></View>
          <View style={styles.privateText}>
            <Text style={styles.fieldLabel}>PHONE NUMBER</Text>
            <Text style={styles.privateValue}>{maskValue(user?.phoneNumber, showSensitive)}</Text>
          </View>
        </View>
      </View>

      {academicChain.length > 0 && (
        <View style={styles.academicCard}>
          <Text style={styles.sectionTitle}>Academic community</Text>
          {academicChain.map((group, index) => (
            <View key={group.id} style={styles.breadcrumbRow}>
              <View style={styles.breadcrumbDot} />
              <Text style={styles.breadcrumbText}>{group.name}</Text>
              {index < academicChain.length - 1 ? <Ionicons name="chevron-down" size={14} color={colors.iconMuted} /> : null}
            </View>
          ))}
        </View>
      )}

      {isStudent ? (
        <>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Institution services</Text>
              <Text style={styles.sectionSubtitle}>University services available through your account.</Text>
            </View>
          </View>
          <View style={styles.servicesGrid}>
            {INSTITUTION_SERVICES.map((service) => (
              <TouchableOpacity
                key={service.key}
                accessibilityRole="button"
                style={styles.serviceCard}
                onPress={() => handleServicePress(service)}
              >
                <View style={styles.serviceIcon}>
                  <Ionicons name={service.icon as any} size={21} color={colors.primary} />
                </View>
                <View style={styles.serviceText}>
                  <Text style={styles.serviceTitle}>{service.title}</Text>
                  <Text style={styles.serviceDescription}>{service.description}</Text>
                  <Text style={[styles.serviceStatus, service.connected ? styles.connectedStatus : styles.pendingStatus]}>
                    {service.connected ? 'Available' : 'Institution integration required'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.iconMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </>
      ) : null}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Account settings</Text>
          <Text style={styles.sectionSubtitle}>Manage your app preferences and privacy.</Text>
        </View>
      </View>
      <View style={styles.settingsCard}>
        {SETTINGS_ROWS.map((row, index) => (
          <TouchableOpacity
            key={row.key}
            style={[styles.settingsRow, index === SETTINGS_ROWS.length - 1 && styles.settingsRowLast]}
            onPress={() => handleRowPress(row)}
          >
            <Ionicons name={row.icon as any} size={20} color={colors.primary} style={styles.settingsIcon} />
            <View style={styles.settingsTextWrap}>
              <Text style={styles.settingsLabel}>{row.label}</Text>
              {row.key === 'appearance' ? (
                <Text style={styles.settingsHint}>{preference === 'system' ? 'System default' : preference === 'dark' ? 'Dark mode' : 'Light mode'}</Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.iconMuted} />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} style={styles.settingsIcon} />
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Delete account"
        style={styles.deleteRow}
        onPress={() => setDeleteModalVisible(true)}
      >
        <Ionicons name="trash-outline" size={20} color={colors.danger} style={styles.settingsIcon} />
        <Text style={styles.deleteText}>Delete Account</Text>
      </TouchableOpacity>

      <Modal visible={deleteModalVisible} transparent animationType="fade" onRequestClose={() => { if (!deleting) setDeleteModalVisible(false) }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete your account?</Text>
            <Text style={styles.modalBody}>This permanently removes your account and associated personal records. This action cannot be undone. Some uploaded files may require administrator cleanup if the storage provider is unavailable.</Text>
            <TextInput
              style={styles.modalInput}
              value={deletePassword}
              onChangeText={setDeletePassword}
              placeholder="Confirm your password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              editable={!deleting}
              autoComplete="current-password"
              accessibilityLabel="Confirm your password"
            />
            <TextInput
              style={styles.modalInput}
              value={deletePhrase}
              onChangeText={setDeletePhrase}
              placeholder="Type DELETE to confirm"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              editable={!deleting}
              accessibilityLabel="Type DELETE to confirm account deletion"
            />
            <TouchableOpacity style={styles.modalButton} onPress={handleDeleteAccount} disabled={deleting}>
              {deleting ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalButtonText}>Permanently Delete Account</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setDeleteModalVisible(false)} disabled={deleting}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {loading ? <ActivityIndicator color={colors.primary} style={styles.loadingIndicator} /> : null}
    </ScrollView>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 18, paddingBottom: 56, maxWidth: 760, width: '100%', alignSelf: 'center' },
    pageHeader: { marginBottom: 18 },
    eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.4, color: colors.primary, marginBottom: 6 },
    pageTitle: { fontSize: 28, fontWeight: '800', color: colors.text },
    pageSubtitle: { fontSize: 13, color: colors.textMuted, marginTop: 5, lineHeight: 19 },
    identityCard: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 22 },
    identityTop: { flexDirection: 'row', alignItems: 'center' },
    avatarWrap: { width: 68, height: 68, marginRight: 14 },
    avatarCircle: { width: 68, height: 68, borderRadius: 34, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarImage: { width: 68, height: 68, borderRadius: 34 },
    avatarEditButton: { position: 'absolute', right: -2, bottom: -2, width: 25, height: 25, borderRadius: 13, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: '#fff', fontSize: 23, fontWeight: '800' },
    identityHeading: { flex: 1 },
    name: { fontSize: 19, fontWeight: '800', color: colors.text },
    identitySub: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
    statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 7, gap: 6 },
    statusDot: { width: 7, height: 7, borderRadius: 4 },
    statusText: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
    identityDivider: { height: 1, backgroundColor: colors.border, marginVertical: 17 },
    identityGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 15 },
    identityField: { width: '50%', paddingRight: 8 },
    fieldLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8, color: colors.textMuted, marginBottom: 5 },
    fieldValue: { fontSize: 13, fontWeight: '700', color: colors.text, textTransform: 'capitalize' },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 3 },
    sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
    sectionSubtitle: { fontSize: 11, color: colors.textMuted, marginTop: 3 },
    revealButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.primarySoft },
    revealText: { fontSize: 12, fontWeight: '800', color: colors.primary },
    privateCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15, marginBottom: 22 },
    privateRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
    privateIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    privateText: { flex: 1 },
    privateValue: { fontSize: 13, color: colors.text, fontWeight: '700' },
    privateDivider: { height: 1, backgroundColor: colors.border, marginLeft: 48 },
    academicCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 15, marginBottom: 22 },
    breadcrumbRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 12 },
    breadcrumbDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
    breadcrumbText: { flex: 1, fontSize: 12, color: colors.text, fontWeight: '600' },
    servicesGrid: { gap: 9, marginBottom: 22 },
    serviceCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 13 },
    serviceIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    serviceText: { flex: 1 },
    serviceTitle: { fontSize: 13, color: colors.text, fontWeight: '800' },
    serviceDescription: { fontSize: 11, color: colors.textMuted, marginTop: 3, lineHeight: 16 },
    serviceStatus: { fontSize: 10, fontWeight: '800', marginTop: 6 },
    connectedStatus: { color: colors.success },
    pendingStatus: { color: colors.warning },
    settingsCard: { width: '100%', backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 18 },
    settingsRow: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
    settingsRowLast: { borderBottomWidth: 0 },
    settingsIcon: { marginRight: 13 },
    settingsTextWrap: { flex: 1 },
    settingsLabel: { fontSize: 14, color: colors.text, fontWeight: '600' },
    settingsHint: { fontSize: 11, color: colors.textMuted, marginTop: 3 },
    logoutRow: { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border, padding: 15 },
    logoutText: { fontSize: 14, color: colors.danger, fontWeight: '700' },

    deleteRow: { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.danger, padding: 15, marginTop: 12 },
    deleteText: { fontSize: 14, color: colors.danger, fontWeight: '700' },
    modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 20 },
    modalCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
    modalTitle: { fontSize: 19, fontWeight: '800', color: colors.text, marginBottom: 10 },
    modalBody: { fontSize: 13, lineHeight: 19, color: colors.textMuted, marginBottom: 16 },
    modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, padding: 12, color: colors.text, marginBottom: 10 },
    modalButton: { backgroundColor: colors.danger, padding: 14, borderRadius: 9, alignItems: 'center', marginTop: 4 },
    modalButtonText: { color: '#fff', fontWeight: '700' },
    cancelButton: { padding: 12, alignItems: 'center', marginTop: 4 },
    cancelButtonText: { color: colors.text, fontWeight: '600' },

    loadingIndicator: { marginTop: 15 },
  })
}
