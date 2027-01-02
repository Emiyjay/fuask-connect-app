import { useCallback, useEffect, useState } from 'react'
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { authStorage } from '../../utils/authStorage'
import api from '../../config/api'
import { useAppTheme } from '../../context/ThemeContext'
import FeatureHeader from '../../components/FeatureHeader'

type RequestUser = { userId: string; displayName: string; department?: string | null; role: string }
type RequestItem = { requestId: string; createdAt: string; user: RequestUser }

export default function ConnectionRequestsScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [incoming, setIncoming] = useState<RequestItem[]>([])
  const [outgoing, setOutgoing] = useState<RequestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return }
    const res = await api.get('/connections/requests', { headers: { Authorization: `Bearer ${token}` } })
    setIncoming(res.data.data?.incoming || [])
    setOutgoing(res.data.data?.outgoing || [])
  }, [router])

  useEffect(() => { load().catch(() => Alert.alert('Error', 'Could not load connection requests.')).finally(() => setLoading(false)) }, [load])

  async function act(requestId: string, action: 'accept' | 'decline' | 'cancel') {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return }
    setBusyId(requestId)
    try {
      if (action === 'cancel') await api.delete(`/connections/requests/${requestId}`, { headers: { Authorization: `Bearer ${token}` } })
      else await api.post(`/connections/requests/${requestId}/${action}`, {}, { headers: { Authorization: `Bearer ${token}` } })
      await load()
    } catch (e: any) { Alert.alert('Unable to update request', e.response?.data?.error || 'Please try again.') }
    finally { setBusyId(null) }
  }

  async function refresh() { setRefreshing(true); try { await load() } finally { setRefreshing(false) } }
  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <FeatureHeader title="Connection requests" fallbackHref="/community" />
      <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      data={[] as RequestItem[]}
      ListHeaderComponent={<>
        <Text style={styles.heading}>Incoming requests</Text>
        {incoming.length === 0 ? <Text style={styles.empty}>No new connection requests.</Text> : incoming.map(item => <View key={item.requestId} style={styles.card}><View style={styles.main}><Text style={styles.name}>{item.user.displayName}</Text><Text style={styles.meta}>{item.user.department || item.user.role}</Text></View><TouchableOpacity style={styles.accept} disabled={busyId === item.requestId} onPress={() => act(item.requestId, 'accept')}><Text style={styles.buttonText}>Accept</Text></TouchableOpacity><TouchableOpacity style={styles.decline} disabled={busyId === item.requestId} onPress={() => act(item.requestId, 'decline')}><Text style={styles.declineText}>Decline</Text></TouchableOpacity></View>)}
        <Text style={styles.heading}>Sent requests</Text>
        {outgoing.length === 0 ? <Text style={styles.empty}>You have no pending sent requests.</Text> : outgoing.map(item => <View key={item.requestId} style={styles.card}><View style={styles.main}><Text style={styles.name}>{item.user.displayName}</Text><Text style={styles.meta}>Waiting for response</Text></View><TouchableOpacity style={styles.decline} disabled={busyId === item.requestId} onPress={() => act(item.requestId, 'cancel')}><Text style={styles.declineText}>Cancel</Text></TouchableOpacity></View>)}
      </>}
      />
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingBottom: 40 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
    heading: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 10, marginBottom: 12 },
    empty: { color: colors.textMuted, fontSize: 13, marginBottom: 16 },
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginBottom: 9, gap: 7 },
    main: { flex: 1 },
    name: { color: colors.text, fontSize: 14, fontWeight: '700' },
    meta: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
    accept: { backgroundColor: colors.primary, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 8 },
    buttonText: { color: '#fff', fontWeight: '700', fontSize: 11 },
    decline: { borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 },
    declineText: { color: colors.textMuted, fontWeight: '700', fontSize: 11 }
  })
}
