import { useCallback, useEffect, useState } from 'react'
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { authStorage } from '../../utils/authStorage'
import api from '../../config/api'
import { useAppTheme } from '../../context/ThemeContext'
import FeatureHeader from '../../components/FeatureHeader'

type Connection = { connectionId: string; user: { userId: string; displayName: string; department?: string | null; role: string } }

export default function MyConnectionsScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [items, setItems] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)

  const load = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return }
    const res = await api.get('/connections', { headers: { Authorization: `Bearer ${token}` } })
    setItems(res.data.data || [])
  }, [router])

  useEffect(() => { load().catch(() => Alert.alert('Error', 'Could not load your connections.')).finally(() => setLoading(false)) }, [load])
  async function refresh() { setRefreshing(true); try { await load() } finally { setRefreshing(false) } }

  async function remove(userId: string) {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return }
    setRemoving(userId)
    try { await api.delete(`/connections/${userId}`, { headers: { Authorization: `Bearer ${token}` } }); setItems(current => current.filter(item => item.user.userId !== userId)) }
    catch (e: any) { Alert.alert('Could not remove connection', e.response?.data?.error || 'Please try again.') }
    finally { setRemoving(null) }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
  return <View style={styles.container}><FeatureHeader title="My connections" fallbackHref="/community" /><FlatList style={styles.container} contentContainerStyle={styles.content} data={items} keyExtractor={item => item.connectionId} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />} ListEmptyComponent={<Text style={styles.empty}>Your accepted connections will appear here.</Text>} renderItem={({ item }) => <View style={styles.card}><View style={styles.main}><Text style={styles.name}>{item.user.displayName}</Text><Text style={styles.meta}>{item.user.department || item.user.role}</Text></View><TouchableOpacity style={styles.chat} onPress={() => router.push(`/messages/${item.user.userId}?name=${encodeURIComponent(item.user.displayName)}`)}><Text style={styles.chatText}>Message</Text></TouchableOpacity><TouchableOpacity style={styles.remove} disabled={removing === item.user.userId} onPress={() => remove(item.user.userId)}><Text style={styles.removeText}>Remove</Text></TouchableOpacity></View>} /></View>
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingBottom: 40 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
    empty: { color: colors.textMuted, textAlign: 'center', padding: 30 },
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginBottom: 9, gap: 7 },
    main: { flex: 1 },
    name: { color: colors.text, fontSize: 14, fontWeight: '700' },
    meta: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
    chat: { backgroundColor: colors.primary, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 8 },
    chatText: { color: '#fff', fontSize: 11, fontWeight: '700' },
    remove: { borderWidth: 1, borderColor: colors.border, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 8 },
    removeText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' }
  })
}
