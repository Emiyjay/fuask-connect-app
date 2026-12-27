import { useAppTheme } from '../../context/ThemeContext'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { Ionicons } from '@expo/vector-icons'
import api from '../../config/api'


type Role = 'hod' | 'dean' | 'super_admin' | string

type Student = {
  id: string
  displayName: string
  matricNumber?: string
  department?: string
  faculty?: string
  level?: number | string | null
  accountStatus?: 'active' | 'withdrawn' | 'expelled' | 'suspended'
  isVerified?: boolean
}

const STATUS_FILTERS = ['all', 'active', 'suspended', 'withdrawn', 'expelled'] as const

export default function StudentDirectory() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [role, setRole] = useState<Role>('')
  const [students, setStudents] = useState<Student[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>('all')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (showLoader = true) => {
    const token = await SecureStore.getItemAsync('token')
    const raw = await SecureStore.getItemAsync('user')

    if (!token || !raw) {
      router.replace('/login')
      return
    }

    let parsed: { role?: Role }
    try {
      parsed = JSON.parse(raw)
    } catch {
      router.replace('/login')
      return
    }

    setRole(parsed.role || '')
    if (!['hod', 'dean', 'super_admin'].includes(parsed.role || '')) {
      router.replace('/home')
      return
    }

    if (showLoader) setLoading(true)

    try {
      const params: Record<string, string> = {}
      const cleanQuery = query.trim()
      if (cleanQuery.length >= 2) params.q = cleanQuery
      if (status !== 'all') params.status = status

      const response = await api.get('/student-directory', {
        params,
        headers: { Authorization: 'Bearer ' + token }
      })
      setStudents(response.data.data || [])
    } catch (error: any) {
      if (error.response?.status !== 401) {
        Alert.alert('Student Directory', error.response?.data?.error || 'Could not load students.')
      }
    } finally {
      if (showLoader) setLoading(false)
    }
  }, [router, query, status])

  useEffect(() => {
    const timer = setTimeout(() => { load() }, query.trim().length >= 2 ? 350 : 0)
    return () => clearTimeout(timer)
  }, [load, query])

  async function refresh() {
    setRefreshing(true)
    await load(false)
    setRefreshing(false)
  }

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={23} color="#222" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.kicker}>INSTITUTIONAL IDENTITY</Text>
          <Text style={styles.title}>Student Directory</Text>
          <Text style={styles.subtitle}>
            {role === 'hod' ? 'Your department' : role === 'dean' ? 'Your faculty' : 'Institution-wide'}
          </Text>
        </View>
        <View style={styles.countBadge}><Text style={styles.countText}>{students.length}</Text></View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={19} color="#777" />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, matric number or department"
          placeholderTextColor="#999"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          maxLength={80}
          accessibilityLabel="Search students"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={19} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filters}>
        {STATUS_FILTERS.map(item => (
          <TouchableOpacity
            key={item}
            style={[styles.filter, status === item && styles.filterActive]}
            onPress={() => setStatus(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: status === item }}
          >
            <Text style={[styles.filterText, status === item && styles.filterTextActive]}>
              {item === 'all' ? 'All' : item[0].toUpperCase() + item.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={students}
        keyExtractor={item => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
        contentContainerStyle={students.length === 0 ? styles.emptyList : styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <StudentCard student={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={40} color="#aaa" />
            <Text style={styles.emptyTitle}>No students found</Text>
            <Text style={styles.emptyText}>
              {query.trim().length >= 2 ? 'Try another name, matric number or department.' : 'There are no students matching the selected filter.'}
            </Text>
          </View>
        }
      />
    </View>
  )
}

function StudentCard({ student }: { student: Student }) {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const verified = student.isVerified
  const status = student.accountStatus || 'active'

  return (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{(student.displayName || '?').trim().charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.cardMain}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{student.displayName}</Text>
          {verified && <Ionicons name="checkmark-circle" size={17} color={colors.primary} />}
        </View>
        <Text style={styles.matric}>{student.matricNumber || 'No matric number'}</Text>
        <Text style={styles.meta}>{student.department || 'Department'} · {student.level ? String(student.level) + 'L' : 'Level unavailable'}</Text>
        <View style={styles.statusRow}>
          <View style={[styles.statusPill, status !== 'active' && styles.statusPillMuted]}>
            <Text style={[styles.statusText, status !== 'active' && styles.statusTextMuted]}>{status}</Text>
          </View>
          <Text style={styles.verificationText}>{verified ? 'Verified identity' : 'Verification pending'}</Text>
        </View>
      </View>
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  header: { paddingTop: 58, paddingHorizontal: 18, paddingBottom: 14, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  kicker: { color: colors.primary, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  title: { color: colors.text, fontSize: 21, fontWeight: '800', marginTop: 2 },
  subtitle: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  countBadge: { backgroundColor: colors.primarySoft, borderRadius: 16, minWidth: 34, paddingHorizontal: 9, paddingVertical: 7, alignItems: 'center' },
  countText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  searchBox: { margin: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 11, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  searchInput: { flex: 1, color: colors.text, fontSize: 13, paddingVertical: 11, marginLeft: 8 },
  filters: { flexDirection: 'row', paddingHorizontal: 14, gap: 7, marginBottom: 10 },
  filter: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 15, paddingHorizontal: 11, paddingVertical: 7 },
  filterActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
  filterTextActive: { color: '#fff' },
  list: { padding: 14, paddingTop: 4, paddingBottom: 30 },
  emptyList: { flexGrow: 1, padding: 30, justifyContent: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10, flexDirection: 'row' },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  avatarText: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  cardMain: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { color: colors.text, fontSize: 14, fontWeight: '800', flexShrink: 1 },
  matric: { color: colors.text, fontSize: 11, marginTop: 3, fontWeight: '600' },
  meta: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 8 },
  statusPill: { backgroundColor: colors.primarySoft, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  statusPillMuted: { backgroundColor: colors.surfaceAlt },
  statusText: { color: colors.primary, fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  statusTextMuted: { color: colors.textMuted },
  verificationText: { color: colors.textMuted, fontSize: 9 },
  empty: { alignItems: 'center' },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: '800', marginTop: 10 },
  emptyText: { color: colors.textMuted, fontSize: 11, textAlign: 'center', lineHeight: 17, marginTop: 4 }
  })
}
