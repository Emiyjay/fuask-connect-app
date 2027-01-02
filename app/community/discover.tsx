import { useCallback, useEffect, useState } from 'react'
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { authStorage } from '../../utils/authStorage'
import api from '../../config/api'
import { useAppTheme } from '../../context/ThemeContext'
import FeatureHeader from '../../components/FeatureHeader'

type Student = { userId: string; displayName: string; role: string; department?: string | null; faculty?: string | null; level?: string | null; connectionStatus: 'none' | 'sent' | 'received' | 'connected' | 'unavailable' }

export default function DiscoverStudentsScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async (search: string) => {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return }
    try {
      const res = await api.get('/connections/discover', { params: { q: search.trim() }, headers: { Authorization: `Bearer ${token}` } })
      setStudents(res.data.data || [])
      setError('')
    } catch (e: any) {
      setError(e.response?.data?.error || 'Could not load students. Try again.')
    }
  }, [router])

  useEffect(() => {
    const timer = setTimeout(() => { load(query).finally(() => setLoading(false)) }, 300)
    return () => clearTimeout(timer)
  }, [query, load])

  async function sendRequest(userId: string) {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return }
    setSendingId(userId)
    try {
      await api.post(`/connections/requests/${userId}`, {}, { headers: { Authorization: `Bearer ${token}` } })
      setStudents(current => current.map(student => student.userId === userId ? { ...student, connectionStatus: 'sent' } : student))
    } catch (e: any) {
      Alert.alert('Request not sent', e.response?.data?.error || 'Please try again.')
    } finally { setSendingId(null) }
  }

  async function refresh() {
    setRefreshing(true)
    try { await load(query) } finally { setRefreshing(false) }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>

  return (
    <View style={styles.container}>
      <FeatureHeader title="Discover students" fallbackHref="/community" />
      <View style={styles.searchWrap}><Ionicons name="search-outline" size={19} color={colors.textMuted} /><TextInput value={query} onChangeText={setQuery} placeholder="Search by student name" placeholderTextColor={colors.textMuted} style={styles.search} maxLength={60} autoCorrect={false} accessibilityLabel="Search verified students by name" /></View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <FlatList data={students} keyExtractor={item => item.userId} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No verified students found.</Text>} renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{item.displayName.slice(0, 1).toUpperCase()}</Text></View>
          <View style={styles.main}><Text style={styles.name}>{item.displayName}</Text><Text style={styles.meta}>{[item.department, item.level ? `${item.level} Level` : item.role].filter(Boolean).join(' · ')}</Text></View>
          {item.connectionStatus === 'none' ? <TouchableOpacity style={styles.action} disabled={sendingId === item.userId} onPress={() => sendRequest(item.userId)}>{sendingId === item.userId ? <ActivityIndicator color="#fff" /> : <Text style={styles.actionText}>Connect</Text>}</TouchableOpacity> : <Text style={styles.status}>{item.connectionStatus === 'sent' ? 'Requested' : item.connectionStatus === 'received' ? 'Pending' : item.connectionStatus === 'connected' ? 'Connected' : 'Unavailable'}</Text>}
        </View>
      )} />
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, padding: 16 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
    searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 12, marginBottom: 12 },
    search: { flex: 1, color: colors.text, paddingVertical: 12, fontSize: 14 },
    list: { paddingBottom: 30 },
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 12, marginBottom: 9 },
    avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
    avatarText: { color: '#fff', fontWeight: '800', fontSize: 16 },
    main: { flex: 1 },
    name: { color: colors.text, fontWeight: '700', fontSize: 14 },
    meta: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
    action: { backgroundColor: colors.primary, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 9, minWidth: 76, alignItems: 'center' },
    actionText: { color: '#fff', fontWeight: '700', fontSize: 12 },
    status: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
    error: { color: '#c0392b', marginBottom: 10 },
    empty: { color: colors.textMuted, textAlign: 'center', padding: 30 }
  })
}
