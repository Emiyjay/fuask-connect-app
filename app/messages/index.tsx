import { useState, useEffect, useCallback } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { authStorage } from '../../utils/authStorage'
import { Ionicons } from '@expo/vector-icons'
import api from '../../config/api'
import { ensureKeysRegistered } from '../../utils/e2e'
import { useAppTheme } from '../../context/ThemeContext'

type Conversation = { userId?: string; _id?: string; displayName?: string; name?: string; department?: string; unread?: number }

export default function ConversationsListScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [composerOpen, setComposerOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [searching, setSearching] = useState(false)

  const getToken = async () => {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return null }
    return token
  }

  const loadConversations = useCallback(async () => {
    const token = await getToken(); if (!token) return
    try {
      const user = await authStorage.getUser<{ id?: string; _id?: string }>()
      const currentUserId = user?.id || user?._id
      if (!currentUserId) throw new Error('Authenticated user ID is unavailable.')
      await ensureKeysRegistered(token, currentUserId)
      const res = await api.get('/messages/conversations', { headers: { Authorization: `Bearer ${token}` } })
      setConversations(res.data.data || [])
    } catch { Alert.alert('Error', 'Could not load your messages.') }
  }, [])

  useFocusEffect(
    useCallback(() => {
      let active = true
      setLoading(true)
      loadConversations().finally(() => {
        if (active) setLoading(false)
      })
      return () => {
        active = false
      }
    }, [loadConversations])
  )


  async function onRefresh() { setRefreshing(true); try { await loadConversations() } finally { setRefreshing(false) } }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>

  return (
    <View style={styles.container}>
      <FlatList
        contentContainerStyle={styles.content}
        data={conversations}
        keyExtractor={(item, i) => item.userId || item._id || String(i)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        ListEmptyComponent={<View style={styles.empty}><Ionicons name="chatbubbles-outline" size={42} color={colors.iconMuted} /><Text style={styles.emptyTitle} accessibilityRole="header">Start your first conversation</Text><Text style={styles.emptyText}>Accept a connection request before starting a private conversation.</Text></View>}
        renderItem={({ item }) => {
          const id = item.userId || item._id || ''
          const name = item.displayName || item.name || 'User'
          return <TouchableOpacity style={styles.row} onPress={() => router.push(`/messages/${id}?name=${encodeURIComponent(name)}`)} accessibilityRole="button" accessibilityLabel={`Open conversation with ${name}`}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{name.slice(0, 2).toUpperCase()}</Text></View>
            <View style={styles.rowMain}><Text style={styles.rowName}>{name}</Text>{item.department && <Text style={styles.rowPreview}>{item.department}</Text>}</View>
            {!!item.unread && <View style={styles.unread}><Text style={styles.unreadText}>{item.unread > 99 ? '99+' : item.unread}</Text></View>}
          </TouchableOpacity>
        }}
      />
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/community/connections')} accessibilityRole="button" accessibilityLabel="View my connections"><Ionicons name="people-outline" size={24} color="#fff" /></TouchableOpacity>
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 16, paddingBottom: 90 }, centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border }, avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }, avatarSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }, avatarText: { color: '#fff', fontWeight: '700', fontSize: 14 }, rowMain: { flex: 1 }, rowName: { fontSize: 15, fontWeight: '700', color: colors.text }, rowPreview: { fontSize: 12, color: colors.textMuted, marginTop: 3 }, unread: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }, unreadText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  empty: { alignItems: 'center', paddingTop: 100, paddingHorizontal: 30 }, emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 14 }, emptyText: { textAlign: 'center', color: colors.textMuted, lineHeight: 20, marginTop: 6 }, fab: { position: 'absolute', right: 20, bottom: 22, width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  })
}
