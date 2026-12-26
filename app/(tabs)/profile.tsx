import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../../config/api'
import { authStorage } from '../../utils/authStorage'
import { useAppTheme } from '../../context/ThemeContext'

const HIERARCHY_ORDER = ['school', 'faculty', 'department', 'cohort']

type UserData = {
  displayName: string
  role: string
  department: string
  level: string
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

export default function ProfileScreen() {
  const router = useRouter()
  const { colors, preference, setPreference } = useAppTheme()
  const styles = createStyles(colors)
  const [user, setUser] = useState<UserData | null>(null)
  const [academicChain, setAcademicChain] = useState<GroupItem[]>([])

  useEffect(() => {
    authStorage.getUser<UserData>().then((storedUser) => {
      if (storedUser) setUser(storedUser)
    })

    authStorage.getToken().then(async (token) => {
      if (!token) { router.replace('/login'); return }
      try {
        const res = await api.get('/groups/mine', {
          headers: { Authorization: `Bearer ${token}` }
        })
        const groups: GroupItem[] = res.data.data || []
        const chain = HIERARCHY_ORDER
          .map((type) => groups.find((g) => g.type === type))
          .filter((g): g is GroupItem => Boolean(g))
        setAcademicChain(chain)
      } catch {
        // silently skip — profile still works without the breadcrumb
      }
    })
  }, [router])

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
      Alert.alert(row.label, 'Coming soon.')
    }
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

  const initials = user?.displayName
    ? user.displayName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '—'

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.avatarCircle}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>
      <Text style={styles.name}>{user?.displayName || 'Loading…'}</Text>

      {user && (
        <View style={styles.badgeRow}>
          <View style={styles.badge}><Text style={styles.badgeText}>{user.department}</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>{user.level}</Text></View>
          <View style={[styles.badge, styles.badgeRole]}><Text style={[styles.badgeText, styles.badgeRoleText]}>{user.role}</Text></View>
        </View>
      )}

      {academicChain.length > 0 && (
        <View style={styles.breadcrumbCard}>
          {academicChain.map((g, i) => (
            <View key={g.id} style={styles.breadcrumbRow}>
              <Text style={styles.breadcrumbText}>{g.name}</Text>
              {i < academicChain.length - 1 && (
                <Ionicons name="chevron-down" size={14} color={colors.iconMuted} style={styles.breadcrumbArrow} />
              )}
            </View>
          ))}
        </View>
      )}

      <View style={styles.settingsCard}>
        {SETTINGS_ROWS.map((row, i) => (
          <TouchableOpacity
            key={row.key}
            style={[styles.settingsRow, i === SETTINGS_ROWS.length - 1 && styles.settingsRowLast]}
            onPress={() => handleRowPress(row)}
          >
            <Ionicons name={row.icon as any} size={20} color={colors.primary} style={styles.settingsIcon} />
            <View style={styles.settingsTextWrap}><Text style={styles.settingsLabel}>{row.label}</Text>{row.key === 'appearance' ? <Text style={styles.settingsHint}>{preference === 'system' ? 'System default' : preference === 'dark' ? 'Dark mode' : 'Light mode'}</Text> : null}</View>
            <Ionicons name="chevron-forward" size={18} color={colors.iconMuted} />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} style={styles.settingsIcon} />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, alignItems: 'center', paddingBottom: 60 },
  avatarCircle: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 12, marginBottom: 14 },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '700' },
  name: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 10 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  badge: { backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '600', color: colors.primary, textTransform: 'capitalize' },
  badgeRole: { backgroundColor: colors.primary },
  badgeRoleText: { color: '#fff' },
  breadcrumbCard: { width: '100%', backgroundColor: colors.surface, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  breadcrumbRow: { alignItems: 'center' },
  breadcrumbText: { fontSize: 13, color: colors.textMuted, fontWeight: '600', textAlign: 'center' },
  breadcrumbArrow: { marginVertical: 2 },
  settingsCard: { width: '100%', backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  settingsRowLast: { borderBottomWidth: 0 },
  settingsIcon: { marginRight: 14 },
  settingsTextWrap: { flex: 1 },
  settingsLabel: { fontSize: 15, color: colors.text },
  settingsHint: { fontSize: 11, color: colors.textMuted, marginTop: 3 },
  logoutRow: { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16 },
  logoutText: { fontSize: 15, color: colors.danger, fontWeight: '600' }
  })
}
