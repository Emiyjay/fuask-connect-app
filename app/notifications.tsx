import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text,
  TouchableOpacity, View
} from 'react-native'
import { Stack, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import { authStorage } from '../utils/authStorage'
import { useAppTheme } from '../context/ThemeContext'

type NotificationItem = {
  _id: string
  category: 'announcement' | 'timetable' | 'exam' | 'academic' | 'message' | 'community' | 'marketplace' | 'system'
  priority: 'critical' | 'urgent' | 'important' | 'community' | 'digest'
  title: string
  body: string
  actionPath?: string | null
  readAt?: string | null
  createdAt: string
}

const PRIORITY_LABELS: Record<NotificationItem['priority'], string> = {
  critical: 'CRITICAL',
  urgent: 'URGENT',
  important: 'IMPORTANT',
  community: 'COMMUNITY',
  digest: 'UPDATE',
}

function timeLabel(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  return date.toLocaleString(undefined, {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
  })
}

export default function NotificationsScreen() {
  const router = useRouter()
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [markingAll, setMarkingAll] = useState(false)
  const [cursor, setCursor] = useState<{ before: string; beforeId: string } | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [paginationError, setPaginationError] = useState('')
  const requestVersionRef = useRef(0)
  const loadingMoreRef = useRef(false)

  const load = useCallback(async () => {
    const requestVersion = ++requestVersionRef.current
    loadingMoreRef.current = false
    setLoadingMore(false)
    setError('')
    setPaginationError('')
    try {
      const token = await authStorage.getToken()
      if (requestVersion !== requestVersionRef.current) return
      if (!token) {
        router.replace('/login')
        return
      }
      const response = await api.get('/notifications?limit=50', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (requestVersion !== requestVersionRef.current) return
      setItems(response.data?.data || [])
      setUnreadCount((response.data?.data || []).filter((item: NotificationItem) => !item.readAt).length)
      try {
        const countResponse = await api.get('/notifications/unread-count', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (requestVersion === requestVersionRef.current) {
          setUnreadCount(Number(countResponse.data?.count) || 0)
        }
      } catch {
        // Keep the inbox usable if the optional count request fails.
      }
      const pagination = response.data?.pagination
      setHasMore(Boolean(pagination?.hasMore && pagination?.nextBefore && pagination?.nextBeforeId))
      setCursor(pagination?.hasMore && pagination?.nextBefore && pagination?.nextBeforeId
        ? { before: pagination.nextBefore, beforeId: pagination.nextBeforeId }
        : null)
    } catch (requestError: any) {
      if (requestVersion === requestVersionRef.current) {
        setError(requestError.response?.data?.error || 'Could not load your notifications. Check your connection and try again.')
      }
    }
  }, [router])

  const loadMore = useCallback(async () => {
    if (!hasMore || !cursor || loadingMoreRef.current || loadingMore) return
    const requestVersion = requestVersionRef.current
    loadingMoreRef.current = true
    setLoadingMore(true)
    setPaginationError('')
    try {
      const token = await authStorage.getToken()
      if (requestVersion !== requestVersionRef.current) return
      if (!token) {
        router.replace('/login')
        return
      }
      const response = await api.get('/notifications', {
        params: { limit: 50, before: cursor.before, beforeId: cursor.beforeId },
        headers: { Authorization: `Bearer ${token}` }
      })
      if (requestVersion !== requestVersionRef.current) return
      const nextItems: NotificationItem[] = response.data?.data || []
      setItems(current => {
        const existing = new Set(current.map(item => item._id))
        return [...current, ...nextItems.filter(item => !existing.has(item._id))]
      })
      const pagination = response.data?.pagination
      setHasMore(Boolean(pagination?.hasMore && pagination?.nextBefore && pagination?.nextBeforeId))
      setCursor(pagination?.hasMore && pagination?.nextBefore && pagination?.nextBeforeId
        ? { before: pagination.nextBefore, beforeId: pagination.nextBeforeId }
        : null)
    } catch (requestError: any) {
      if (requestVersion === requestVersionRef.current) {
        setPaginationError(requestError.response?.data?.error || 'Could not load more notifications. Please try again.')
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        loadingMoreRef.current = false
        setLoadingMore(false)
      }
    }
  }, [cursor, hasMore, loadingMore, router])

  useEffect(() => {
    let active = true
    const initialLoad = async () => {
      await load()
      if (active) setLoading(false)
    }
    initialLoad()
    return () => {
      active = false
      requestVersionRef.current += 1
      loadingMoreRef.current = false
    }
  }, [load])

  async function markRead(item: NotificationItem) {
    if (item.readAt) return
    try {
      const token = await authStorage.getToken()
      if (!token) { router.replace('/login'); return }
      await api.patch(`/notifications/${item._id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setItems(current => current.map(entry => entry._id === item._id
        ? { ...entry, readAt: new Date().toISOString() }
        : entry))
      setUnreadCount(current => Math.max(0, current - 1))
    } catch {
      setError('We could not update this notification. Please try again.')
    }
  }

  async function markAllRead() {
    setMarkingAll(true)
    try {
      const token = await authStorage.getToken()
      if (!token) { router.replace('/login'); return }
      await api.patch('/notifications/read-all', {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const now = new Date().toISOString()
      setItems(current => current.map(item => ({ ...item, readAt: item.readAt || now })))
      setUnreadCount(0)
    } catch {
      setError('Could not mark all notifications as read. Please try again.')
    } finally {
      setMarkingAll(false)
    }
  }

  async function openNotification(item: NotificationItem) {
    await markRead(item)
    const path = item.actionPath
    // Only navigate to known internal app routes; never pass arbitrary URLs to the router.
    if (path === '/announcements') router.push('/home')
    else if (path === '/timetable') router.push('/timetable')
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Notifications', headerShown: true, headerTintColor: colors.text, headerStyle: { backgroundColor: colors.background } }} />
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Your activity</Text>
          <Text style={styles.subheading}>{unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={unreadCount === 0 || markingAll}
          onPress={markAllRead}
          style={[styles.markAllButton, (unreadCount === 0 || markingAll) && styles.disabled]}
        >
          {markingAll ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.markAllText}>Mark all read</Text>}
        </TouchableOpacity>
      </View>

      {error ? (
        <TouchableOpacity accessibilityRole="button" onPress={load} style={styles.errorCard}>
          <Ionicons name="cloud-offline-outline" size={20} color={colors.danger} />
          <Text style={styles.errorText}>{error} Tap to retry.</Text>
        </TouchableOpacity>
      ) : null}

      {loading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /><Text style={styles.helper}>Loading notifications…</Text></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item._id}
          contentContainerStyle={items.length ? styles.list : styles.emptyList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); try { await load() } finally { setRefreshing(false) } }} tintColor={colors.primary} />}
          ListFooterComponent={hasMore ? (
            <View style={styles.paginationFooter}>
              {paginationError ? <Text style={styles.paginationError}>{paginationError}</Text> : null}
              <TouchableOpacity accessibilityRole="button" disabled={loadingMore} onPress={loadMore} style={[styles.loadMoreButton, loadingMore && styles.disabled]}>
                {loadingMore ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.markAllText}>Load more notifications</Text>}
              </TouchableOpacity>
            </View>
          ) : paginationError ? <Text style={styles.paginationError}>{paginationError}</Text> : undefined}
          ListEmptyComponent={error ? undefined : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><Ionicons name="notifications-off-outline" size={30} color={colors.primary} /></View>
              <Text style={styles.emptyTitle}>You&apos;re all caught up</Text>
              <Text style={styles.emptyText}>Important university updates and activity will appear here when they are available.</Text>
            </View>
          )}
          renderItem={({ item }) => {
            const canOpen = item.actionPath === '/announcements' || item.actionPath === '/timetable'
            return (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.readAt ? 'Read' : 'Unread'}`}
              onPress={() => openNotification(item)}
              style={[styles.card, !item.readAt && styles.unreadCard]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.priority, item.priority === 'critical' || item.priority === 'urgent' ? styles.urgent : null]}>{PRIORITY_LABELS[item.priority] || 'UPDATE'}</Text>
                <Text style={styles.time}>{timeLabel(item.createdAt)}</Text>
              </View>
              <View style={styles.titleRow}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                {!item.readAt ? <View style={styles.unreadDot} /> : null}
              </View>
              <Text style={styles.body} numberOfLines={4}>{item.body}</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.category}>{item.category.replace('-', ' ').toUpperCase()}</Text>
                <Text style={styles.openText}>{canOpen ? 'Open' : 'Mark read'} {canOpen ? <Ionicons name="chevron-forward" size={12} color={colors.primary} /> : null}</Text>
              </View>
            </TouchableOpacity>
            )
          }}
        />
      )}
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    heading: { color: colors.text, fontSize: 21, fontWeight: '800' },
    subheading: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
    markAllButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9 },
    markAllText: { color: colors.primary, fontWeight: '700', fontSize: 12 },
    disabled: { opacity: 0.45 },
    list: { paddingHorizontal: 16, paddingBottom: 36 },
    emptyList: { flexGrow: 1, justifyContent: 'center', padding: 22 },
    paginationFooter: { alignItems: 'center', paddingVertical: 18, gap: 8 },
    loadMoreButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 11, minWidth: 180, alignItems: 'center' },
    paginationError: { color: colors.danger, fontSize: 12, textAlign: 'center', marginBottom: 8 },
    card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 15, marginBottom: 11 },
    unreadCard: { borderColor: colors.primary, backgroundColor: colors.surfaceAlt },
    cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
    priority: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
    urgent: { color: colors.danger },
    time: { color: colors.textMuted, fontSize: 11 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    itemTitle: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '800' },
    unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
    body: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 6 },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 13, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
    category: { color: colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
    openText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
    helper: { color: colors.textMuted, fontSize: 13 },
    errorCard: { marginHorizontal: 16, marginBottom: 8, padding: 12, borderRadius: 12, backgroundColor: colors.dangerSoft, flexDirection: 'row', alignItems: 'center', gap: 9 },
    errorText: { flex: 1, color: colors.danger, fontSize: 12, lineHeight: 17 },
    emptyCard: { alignItems: 'center', padding: 24, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
    emptyIcon: { width: 58, height: 58, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
    emptyText: { color: colors.textMuted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 },
  })
}
