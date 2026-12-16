import { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native'
import { useRouter } from 'expo-router'
import * as Storage from '../../utils/storage'
import { Ionicons } from '@expo/vector-icons'
import api from '../../config/api'
import { ThemePreference, useAppTheme } from '../../context/ThemeContext'

type UserData = { displayName: string; role: string; department: string; level: string }
type GroupItem = { id: string; name: string; type: string }

const HIERARCHY_ORDER = ['school', 'faculty', 'department', 'cohort']
const SETTINGS_ROWS = [
  { key: 'notifications', label: 'Notifications', icon: 'notifications-outline' },
  { key: 'privacy-security', label: 'Privacy and Security', icon: 'lock-closed-outline' },
  { key: 'appearance', label: 'Appearance', icon: 'color-palette-outline' },
  { key: 'ndpr', label: 'Data and NDPR Rights', icon: 'document-text-outline', route: '/privacy' },
  { key: 'about', label: 'About FUASK Connect', icon: 'information-circle-outline' },
] as const

const THEME_OPTIONS: { value: ThemePreference; label: string; description: string }[] = [
  { value: 'system', label: 'System default', description: 'Follow your device appearance' },
  { value: 'light', label: 'Light', description: 'Use the light interface' },
  { value: 'dark', label: 'Dark', description: 'Use the dark interface' },
]

export default function ProfileScreen() {
  const router = useRouter()
  const { colors, preference, setPreference, isDark } = useAppTheme()
  const [user, setUser] = useState<UserData | null>(null)
  const [academicChain, setAcademicChain] = useState<GroupItem[]>([])
  const [appearanceVisible, setAppearanceVisible] = useState(false)

  useEffect(() => {
    Storage.getItemAsync('user').then((raw) => {
      if (raw) setUser(JSON.parse(raw))
    }).catch(() => undefined)

    Storage.getItemAsync('token').then(async (token) => {
      if (!token) return
      try {
        const res = await api.get('/groups/mine', { headers: { Authorization: `Bearer ${token}` } })
        const groups: GroupItem[] = res.data.data || []
        setAcademicChain(HIERARCHY_ORDER.map((type) => groups.find((g) => g.type === type)).filter((g): g is GroupItem => Boolean(g)))
      } catch {
        // Profile remains usable if group information is unavailable.
      }
    }).catch(() => undefined)
  }, [])

  function handleRowPress(row: (typeof SETTINGS_ROWS)[number]) {
    if (row.key === 'appearance') {
      setAppearanceVisible(true)
    } else if ('route' in row && row.route) {
      router.push(row.route as any)
    }
  }

  async function handleLogout() {
    await Storage.deleteItemAsync('token')
    await Storage.deleteItemAsync('user')
    router.replace('/login')
  }

  const initials = user?.displayName
    ? user.displayName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '—'

  const styles = createStyles(colors)
  const currentThemeLabel = THEME_OPTIONS.find((option) => option.value === preference)?.label || 'System default'

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.avatarCircle}><Text style={styles.avatarText}>{initials}</Text></View>
      <Text style={styles.name}>{user?.displayName || 'Loading…'}</Text>

      {user && (
        <View style={styles.badgeRow}>
          <View style={styles.badge}><Text style={styles.badgeText}>{user.department}</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>{user.level}</Text></View>
          <View style={[styles.badge, styles.badgeRole]}><Text style={styles.badgeRoleText}>{user.role}</Text></View>
        </View>
      )}

      {academicChain.length > 0 && (
        <View style={styles.card}>
          {academicChain.map((group, index) => (
            <View key={group.id} style={styles.breadcrumbRow}>
              <Text style={styles.breadcrumbText}>{group.name}</Text>
              {index < academicChain.length - 1 && <Ionicons name="chevron-down" size={14} color={colors.textMuted} />}
            </View>
          ))}
        </View>
      )}

      <View style={styles.card}>
        {SETTINGS_ROWS.map((row, index) => (
          <TouchableOpacity key={row.key} style={[styles.settingsRow, index === SETTINGS_ROWS.length - 1 && styles.lastRow]} onPress={() => handleRowPress(row)}>
            <Ionicons name={row.icon as any} size={20} color={colors.primary} style={styles.settingsIcon} />
            <Text style={styles.settingsLabel}>{row.label}</Text>
            {row.key === 'appearance' && <Text style={styles.currentTheme}>{currentThemeLabel}</Text>}
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} style={styles.settingsIcon} />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      <Modal visible={appearanceVisible} transparent animationType="fade" onRequestClose={() => setAppearanceVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Appearance</Text>
              <TouchableOpacity onPress={() => setAppearanceVisible(false)} accessibilityLabel="Close appearance settings">
                <Ionicons name="close" size={23} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>Choose how FUASK Connect should look.</Text>
            {THEME_OPTIONS.map((option) => {
              const selected = preference === option.value
              return (
                <TouchableOpacity key={option.value} style={[styles.optionRow, selected && styles.optionSelected]} onPress={() => setPreference(option.value)}>
                  <View style={styles.optionCopy}>
                    <Text style={styles.optionTitle}>{option.label}</Text>
                    <Text style={styles.optionDescription}>{option.description}</Text>
                  </View>
                  {selected && <Ionicons name="checkmark-circle" size={21} color={colors.primary} />}
                </TouchableOpacity>
              )
            })}
            <TouchableOpacity style={styles.doneButton} onPress={() => setAppearanceVisible(false)}>
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 20, flexWrap: 'wrap', justifyContent: 'center' },
    badge: { backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
    badgeText: { fontSize: 12, fontWeight: '600', color: colors.primary, textTransform: 'capitalize' },
    badgeRole: { backgroundColor: colors.primary },
    badgeRoleText: { fontSize: 12, fontWeight: '600', color: '#fff', textTransform: 'capitalize' },
    card: { width: '100%', backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginBottom: 20, overflow: 'hidden' },
    breadcrumbRow: { alignItems: 'center', paddingVertical: 3 },
    breadcrumbText: { fontSize: 13, color: colors.textMuted, fontWeight: '600', textAlign: 'center' },
    settingsRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
    lastRow: { borderBottomWidth: 0 },
    settingsIcon: { marginRight: 14 },
    settingsLabel: { flex: 1, fontSize: 15, color: colors.text },
    currentTheme: { fontSize: 12, color: colors.textMuted, marginRight: 8 },
    logoutRow: { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16 },
    logoutText: { fontSize: 15, color: colors.danger, fontWeight: '600' },
    modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 22 },
    modalCard: { backgroundColor: colors.surface, borderRadius: 18, padding: 20, borderWidth: 1, borderColor: colors.border },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    modalTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
    modalDescription: { fontSize: 13, color: colors.textMuted, marginTop: 7, marginBottom: 14 },
    optionRow: { flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 10, borderWidth: 1, borderColor: colors.border, marginBottom: 9 },
    optionSelected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
    optionCopy: { flex: 1 },
    optionTitle: { fontSize: 14, color: colors.text, fontWeight: '600' },
    optionDescription: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
    doneButton: { marginTop: 7, backgroundColor: colors.primary, padding: 13, borderRadius: 10, alignItems: 'center' },
    doneButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  })
}
