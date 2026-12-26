import { useState, useEffect, useCallback } from 'react'
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native'
import { authStorage } from '../../utils/authStorage'
import { useRouter } from 'expo-router'
import api from '../../config/api'
import { useAppTheme } from '../../context/ThemeContext'


type ClubItem = {
  id: string
  _id?: string
  name: string
  type: string
  role?: string
}

export default function ClubsScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [myClubs, setMyClubs] = useState<ClubItem[]>([])
  const [discover, setDiscover] = useState<ClubItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [joiningId, setJoiningId] = useState<string | null>(null)

  const getToken = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) {
      router.replace('/login')
      return null
    }
    return token
  }, [router])

  const loadClubs = useCallback(async () => {
    const token = await getToken()
    if (!token) return
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const [mineRes, allRes] = await Promise.all([
        api.get('/groups/mine', { headers }),
        api.get('/groups/clubs', { headers })
      ])
      const mine = (mineRes.data.data || []).filter((g: ClubItem) => g.type === 'club')
      const mineIds = new Set(mine.map((g: ClubItem) => g.id))
      const all = (allRes.data.data || []).filter((g: ClubItem) => !mineIds.has(g._id || g.id))
      setMyClubs(mine)
      setDiscover(all)
      setLoadError(null)
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.replace('/login')
        return
      }
      setLoadError('We could not load your clubs. Check your connection and try again.')
    }
  }, [getToken, router])

  useEffect(() => {
    loadClubs().finally(() => setLoading(false))
  }, [loadClubs])

  async function onRefresh() {
    setRefreshing(true)
    try {
      await loadClubs()
    } finally {
      setRefreshing(false)
    }
  }

  async function handleJoin(clubId: string) {
    const token = await getToken()
    if (!token) return
    setJoiningId(clubId)
    try {
      await api.post(`/groups/${clubId}/join`, {}, { headers: { Authorization: `Bearer ${token}` } })
      await loadClubs()
    } catch (err: any) {
      Alert.alert('Could not join', err.response?.data?.error || 'Something went wrong.')
    } finally {
      setJoiningId(null)
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      data={[]}
      renderItem={null}
      ListHeaderComponent={
        <>
          <Text style={styles.title}>Clubs & Societies</Text>
          {loadError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorText}>{loadError}</Text>
              <TouchableOpacity onPress={loadClubs} accessibilityRole="button">
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>My Clubs</Text>
          {myClubs.length === 0 && !loadError ? (
            <Text style={styles.emptyText}>You haven&apos;t joined any clubs yet.</Text> : null
          )}
          {myClubs.length > 0 ? (
          ) : (
            myClubs.map((club) => (
              <View key={club.id} style={styles.card}>
                <View style={styles.cardMain}>
                  <Text style={styles.cardTitle}>{club.name}</Text>
                  <Text style={styles.cardSubtitle}>{club.type}</Text>
                </View>
                {club.role === 'admin' && (
                  <View style={styles.adminBadge}>
                    <Text style={styles.adminBadgeText}>Admin</Text>
                  </View>
                )}
              </View>
            ))
          ) : null}

          <Text style={styles.sectionTitle}>Discover</Text>
          {discover.length === 0 && !loadError ? (
            <Text style={styles.emptyText}>No other clubs to discover right now.</Text> : null
          )}
          {discover.length > 0 ? (
          ) : (
            discover.map((club) => {
              const id = club._id || club.id
              return (
                <View key={id} style={styles.card}>
                  <View style={styles.cardMain}>
                    <Text style={styles.cardTitle}>{club.name}</Text>
                    <Text style={styles.cardSubtitle}>{club.type}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.joinButton}
                    onPress={() => handleJoin(id)}
                    disabled={joiningId === id}
                  >
                    {joiningId === id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.joinButtonText}>Join</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )
            })
          ) : null}
        </>
      }
    />
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  content: { padding: 20, paddingBottom: 60 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 16 },
  emptyText: { color: colors.textMuted, fontSize: 14, fontStyle: 'italic' },
  errorBanner: { padding: 12, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  errorText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 18 },
  retryText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  card: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  cardMain: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
  cardSubtitle: { fontSize: 12, color: colors.textMuted, textTransform: 'capitalize' },
  adminBadge: { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  adminBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  joinButton: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 },
  joinButtonText: { color: '#fff', fontSize: 12, fontWeight: '700' }
  })
}
