import { useState, useEffect, useCallback, useRef } from 'react'
import { ensureKeysRegistered } from '../../utils/crypto'
import {
  AppState, View, Text, StyleSheet, TouchableOpacity, FlatList, Image, Animated,
  ActivityIndicator, RefreshControl, Modal, TextInput, ScrollView, Alert
} from 'react-native'
import { authStorage } from '../../utils/authStorage'
import * as ImagePicker from 'expo-image-picker'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useFocusEffect, useRouter } from 'expo-router'
import api from '../../config/api'
import SideMenu from '../../components/SideMenu'
import { useAppTheme } from '../../context/ThemeContext'
import SafeRemoteImage from '../../components/SafeRemoteImage'


function getInitials(name?: string) {
  return (name || 'FUASK Connect')
    .trim()
    .split(/\\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function formatRelativeTime(value?: string) {
  if (!value) return 'Recently';
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'Recently';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

type GroupItem = { id: string; name: string; type: string; role?: string }

type Author = { _id: string; displayName: string; role: string; department: string }

type Post = {
  id: string
  content: string
  media: { url: string; type: string }[]
  isPinned: boolean
  likeCount: number
  likedByMe: boolean
  author: Author
  createdAt: string
}

type Comment = {
  _id: string
  content: string
  authorId: Author
  createdAt: string
}

type UserProfile = {
  displayName?: string
  department?: string
  level?: string
  faculty?: string
  facultyName?: string
}

type ClassEntry = {
  _id: string
  courseCode: string
  courseTitle: string
  dayOfWeek: string
  startTime: string
  endTime: string
  venue: string
}

type ExamEntry = {
  id: string
  courseCode: string
  courseTitle: string
  examDate: string
  startTime: string
  venue: string
}

type Announcement = {
  _id: string
  title: string
  body: string
  audience: 'all' | 'faculty' | 'department' | 'level'
  createdAt: string
  createdBy?: { displayName?: string }
}

export default function HomeScreen() {
  const router = useRouter()
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const [heroProgress] = useState(() => new Animated.Value(0))
  const [currentDate, setCurrentDate] = useState(() => new Date())

  useEffect(() => {
    const refreshClock = () => setCurrentDate(new Date())
    const interval = setInterval(refreshClock, 30_000)
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshClock()
    })
    return () => {
      clearInterval(interval)
      subscription.remove()
    }
  }, [])

  useEffect(() => {
    Animated.timing(heroProgress, {
      toValue: 1,
      duration: 520,
      useNativeDriver: true
    }).start()
  }, [heroProgress])
  const [menuOpen, setMenuOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [scope, setScope] = useState<'campus' | 'faculty' | 'department' | 'cohort'>('cohort')
  const [groups, setGroups] = useState<GroupItem[]>([])
  const [activeGroup, setActiveGroup] = useState<GroupItem | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [feedLoading, setFeedLoading] = useState(true)
  const [feedError, setFeedError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [todayClasses, setTodayClasses] = useState<ClassEntry[]>([])
  const [nextExam, setNextExam] = useState<ExamEntry | null>(null)
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [intelligenceLoading, setIntelligenceLoading] = useState(true)
  const [intelligenceErrors, setIntelligenceErrors] = useState({ classes: false, exams: false, announcements: false })

  const [composeVisible, setComposeVisible] = useState(false)
  const [composeText, setComposeText] = useState('')
  const [composeImages, setComposeImages] = useState<string[]>([])
  const [posting, setPosting] = useState(false)

  const [commentsVisible, setCommentsVisible] = useState(false)
  const [activePost, setActivePost] = useState<Post | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [commentText, setCommentText] = useState('')
  const [commentsLoading, setCommentsLoading] = useState(false)

  // Backend restricts posting on school/faculty/department/sug to
  // members with role 'admin' or 'oversight'. Cohort posting is open
  // to any member.
  const canPostHere = !!activeGroup && (scope === 'cohort' || (['campus', 'faculty', 'department'].includes(scope) && ['admin', 'oversight'].includes(activeGroup.role || '')))

  const requestId = useRef(0)

  const loadUnreadNotifications = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) return
    try {
      const response = await api.get('/notifications/unread-count', {
        headers: { Authorization: `Bearer ${token}` }
      })
      const count = Number(response.data?.count ?? 0)
      setUnreadNotifications(Number.isFinite(count) ? Math.max(0, count) : 0)
    } catch {
      // Preserve the last known count while the inbox endpoint is unavailable.
    }
  }, [])

  useFocusEffect(useCallback(() => {
    void loadUnreadNotifications()
  }, [loadUnreadNotifications]))

  const getToken = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) {
      router.replace('/login')
      return null
    }
    return token
  }, [router])

  const loadDashboardIntelligence = useCallback(async () => {
    const token = await getToken()
    if (!token) return
    const headers = { Authorization: `Bearer ${token}` }
    setIntelligenceLoading(true)
    setIntelligenceErrors({ classes: false, exams: false, announcements: false })

    try {
      const [profileResult, classesResult, examsResult, announcementsResult] = await Promise.allSettled([
        api.get('/auth/me', { headers }),
        api.get('/timetable/mine', { headers }),
        api.get('/timetable/exams/mine', { headers }),
        api.get('/announcements', { headers })
      ])

      if (profileResult.status === 'fulfilled') {
        const payload = profileResult.value.data?.data || profileResult.value.data?.user || profileResult.value.data
        setProfile(payload || null)
      } else {
        const stored = await authStorage.getUser<UserProfile>()
        if (stored) setProfile(stored)
      }

      if (classesResult.status === 'fulfilled') {
        const entries: ClassEntry[] = classesResult.value.data?.data || []
        const today = new Date().toLocaleDateString('en-US', {
          weekday: 'long',
          timeZone: 'Africa/Lagos'
        }).toLowerCase()
        setTodayClasses(entries
          .filter((entry) => entry.dayOfWeek?.toLowerCase() === today)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)))
      } else {
        setTodayClasses([])
        setIntelligenceErrors((current) => ({ ...current, classes: true }))
      }

      if (examsResult.status === 'fulfilled') {
        const dateKey = (value: string) => new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Africa/Lagos',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).format(new Date(value))
        const todayKey = dateKey(new Date().toISOString())
        const upcoming: ExamEntry[] = (examsResult.value.data?.data || [])
          .filter((exam: ExamEntry) => dateKey(exam.examDate) >= todayKey)
          .sort((a: ExamEntry, b: ExamEntry) => dateKey(a.examDate).localeCompare(dateKey(b.examDate)))
        setNextExam(upcoming[0] || null)
      } else {
        setNextExam(null)
        setIntelligenceErrors((current) => ({ ...current, exams: true }))
      }

      if (announcementsResult.status === 'fulfilled') {
        setAnnouncements((announcementsResult.value.data?.data || []).slice(0, 3))
      } else {
        setAnnouncements([])
        setIntelligenceErrors((current) => ({ ...current, announcements: true }))
      }
    } finally {
      setIntelligenceLoading(false)
    }
  }, [getToken])

  const loadHome = useCallback(async (currentScope: 'campus' | 'faculty' | 'department' | 'cohort') => {
    const request = ++requestId.current
    setFeedLoading(true)
    setFeedError('')

    try {
      const token = await getToken()
      if (!token) return

      const headers = { Authorization: `Bearer ${token}` }
      const groupsResponse = await api.get('/groups/mine', { headers })
      const freshGroups: GroupItem[] = groupsResponse.data.data || []

      if (request !== requestId.current) return

      setGroups(freshGroups)
      const targetType = currentScope === 'campus' ? 'school' : currentScope
      const group = freshGroups.find((item) => item.type === targetType) || null
      setActiveGroup(group)

      if (!group) {
        setPosts([])
        return
      }

      const postsResponse = await api.get(`/posts/group/${group.id}`, { headers })

      if (request !== requestId.current) return
      setPosts(postsResponse.data.data || [])
    } catch {
      if (request === requestId.current) {
        setFeedError('Could not load the feed. Check your connection and try again.')
        setPosts([])
      }
    } finally {
      if (request === requestId.current) {
        setFeedLoading(false)
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [getToken])

  useEffect(() => {
    authStorage.getToken().then((token) => {
      if (token) {
        ensureKeysRegistered(token).catch((error) => {
          console.warn('Key registration failed', { errorName: error instanceof Error ? error.name : 'UnknownError' })
        })
      }
    }).catch((error) => {
      console.warn('Could not check session', { errorName: error instanceof Error ? error.name : 'UnknownError' })
    })

    loadHome(scope)
    loadDashboardIntelligence()

    return () => {
      requestId.current += 1
    }
  }, [loadHome, loadDashboardIntelligence, scope])

  const onRefresh = () => {
    setRefreshing(true)
    loadHome(scope)
    loadDashboardIntelligence()
  }

  async function pickImages() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo access to attach images.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 5,
      quality: 0.7
    })
    if (!result.canceled) {
      setComposeImages(result.assets.slice(0, 5).map((a) => a.uri))
    }
  }

  async function handlePost() {
    if (!composeText.trim()) {
      Alert.alert('Empty post', 'Write something before posting.')
      return
    }
    const token = await getToken()
    if (!token || !activeGroup) return

    const formData = new FormData()
    formData.append('groupId', activeGroup.id)
    formData.append('content', composeText)
    composeImages.forEach((uri, i) => {
      formData.append('media', { uri, name: `photo${i}.jpg`, type: 'image/jpeg' } as any)
    })

    setPosting(true)
    try {
      await api.post('/posts', formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      })
      setComposeVisible(false)
      setComposeText('')
      setComposeImages([])
      await loadHome(scope)
    } catch (err: any) {
      Alert.alert('Could not post', err.response?.data?.error || 'You may not have permission to post here.')
    } finally {
      setPosting(false)
    }
  }

  async function handleLike(post: Post) {
    const token = await getToken()
    if (!token) return
    try {
      const res = await api.post(`/posts/${post.id}/like`, {}, { headers: { Authorization: `Bearer ${token}` } })
      const { liked, likeCount } = res.data
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, likedByMe: liked, likeCount } : p)))
    } catch {
      Alert.alert('Error', 'Could not update your like.')
    }
  }

  async function openComments(post: Post) {
    setActivePost(post)
    setCommentsVisible(true)
    setCommentsLoading(true)
    const token = await getToken()
    if (!token) return
    try {
      const res = await api.get(`/posts/${post.id}/comments`, { headers: { Authorization: `Bearer ${token}` } })
      setComments(res.data.data || [])
    } catch {
      setComments([])
    } finally {
      setCommentsLoading(false)
    }
  }

  async function handleAddComment() {
    if (!commentText.trim() || !activePost) return
    const token = await getToken()
    if (!token) return
    try {
      await api.post(
        `/posts/${activePost.id}/comments`,
        { content: commentText },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setCommentText('')
      openComments(activePost)
    } catch {
      Alert.alert('Error', 'Could not post your comment.')
    }
  }

  function messageAuthor(author: Author) {
    router.push(`/messages/${author._id}?name=${encodeURIComponent(author.displayName)}`)
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const dashboardName = profile?.displayName || 'Student'
  const rawFacultyName = profile?.facultyName || profile?.faculty || ''
  const canonicalFacultyName = rawFacultyName.replace(/Faculty of Computing and Communication/gi, 'Faculty of Computing')
  const academicLine = [canonicalFacultyName, profile?.department, profile?.level].filter(Boolean).join(' • ')
  const todayLabel = currentDate.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos'
  })
  const localHour = Number(currentDate.toLocaleTimeString('en-GB', {
    hour: '2-digit', hour12: false, timeZone: 'Africa/Lagos'
  }).split(':')[0])
  const greeting = localHour < 12 ? 'Good morning,' : localHour < 17 ? 'Good afternoon,' : 'Good evening,'
  const campusPulseMessage = intelligenceLoading
    ? 'Putting your academic day together…'
    : intelligenceErrors.announcements
      ? 'Your schedule is ready. Campus notices are temporarily unavailable.'
      : announcements.length > 0
        ? `${announcements.length} verified update${announcements.length === 1 ? '' : 's'} to keep you in the loop. No group-chat chasing needed.`
        : todayClasses.length > 0
          ? `${todayClasses.length} class${todayClasses.length === 1 ? '' : 'es'} on your schedule today. One thing at a time.`
          : 'No classes are listed for today. Take a breath and make the day yours.'

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setMenuOpen(true)} accessibilityRole="button" accessibilityLabel="Open navigation menu">
          <Ionicons name="menu-outline" size={26} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.brandLockup}>
          <View style={styles.brandMark}>
            <Ionicons name="school" size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.appName}>FUASK Connect</Text>
            <Text style={styles.appDescriptor}>UNIVERSITY COMMUNITY</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => router.push('/notifications')}
            accessibilityRole="button"
            accessibilityLabel={unreadNotifications > 0 ? `Notifications, ${unreadNotifications} unread` : 'Notifications'}
            style={styles.notificationButton}
          >
            <Ionicons name="notifications-outline" size={23} color={colors.text} />
            {unreadNotifications > 0 ? (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>{unreadNotifications > 99 ? '99+' : unreadNotifications}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/(tabs)/profile')} accessibilityRole="button" accessibilityLabel="Open your profile">
            <Ionicons name="person-circle-outline" size={27} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.feedList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        ListHeaderComponent={
          <View>
            <Animated.View style={[styles.heroWrap, {
            opacity: heroProgress,
            transform: [{ translateY: heroProgress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }]
            }]}>
            <LinearGradient
            colors={[colors.primary, '#123d35']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
            >
            <View style={styles.heroGlow} />
            <View style={styles.heroTopline}>
            <View style={styles.heroEyebrow}>
            <Ionicons name="school-outline" size={12} color="#d9f5e7" />
            <Text style={styles.heroEyebrowText}>ACADEMIC DASHBOARD</Text>
            </View>
            <View style={styles.heroDatePill}>
            <Text style={styles.heroDateText}>{todayLabel}</Text>
            </View>
            </View>
            <Text style={styles.heroGreeting}>{greeting}</Text>
            <Text style={styles.heroName}>{dashboardName.split(' ')[0]}</Text>
            <Text style={styles.heroDescription}>Less chasing updates. More time for what matters.</Text>
            {!!academicLine && <Text style={styles.heroIdentity} numberOfLines={2}>{academicLine}</Text>}
            <View style={styles.heroDivider} />
            <View style={styles.heroMetrics}>
            <View style={styles.heroMetric}>
            <Text style={styles.heroMetricValue}>{intelligenceLoading ? '—' : intelligenceErrors.classes ? '!' : todayClasses.length}</Text>
            <Text style={styles.heroMetricLabel}>TODAY&apos;S CLASSES</Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <View style={styles.heroMetric}>
            <Text style={styles.heroMetricValue}>{intelligenceLoading ? '—' : intelligenceErrors.exams ? '!' : nextExam ? '1' : '—'}</Text>
            <Text style={styles.heroMetricLabel}>NEXT EXAM</Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <View style={styles.heroMetric}>
            <Text style={styles.heroMetricValue}>{intelligenceLoading ? '—' : intelligenceErrors.announcements ? '!' : announcements.length}</Text>
            <Text style={styles.heroMetricLabel}>UPDATES</Text>
            </View>
            </View>
            <View style={styles.heroWatermark}>
            <Ionicons name="school-outline" size={92} color="rgba(255,255,255,0.10)" />
            </View>
            </LinearGradient>
            </Animated.View>

            <Animated.View style={[styles.campusPulseCard, {
              opacity: heroProgress,
              transform: [{ translateY: heroProgress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }]
            }]}>
              <View style={styles.pulseIconWrap}>
                <Ionicons name="sparkles-outline" size={19} color={colors.primary} />
              </View>
              <View style={styles.pulseCopy}>
                <View style={styles.pulseHeadingRow}>
                  <Text style={styles.pulseHeading}>Your campus, minus the noise</Text>
                  <View style={styles.pulseStatus}>
                    <View style={styles.pulseStatusDot} />
                    <Text style={styles.pulseStatusText}>TODAY</Text>
                  </View>
                </View>
                <Text style={styles.pulseMessage}>{campusPulseMessage}</Text>
              </View>
            </Animated.View>

            <View style={styles.quickAccessSection}>
              <View style={styles.quickAccessHeadingRow}>
                <Text style={styles.quickAccessHeading}>Quick access</Text>
                <Text style={styles.quickAccessHint}>Your campus essentials</Text>
              </View>
              <View style={styles.quickAccessGrid}>
                <TouchableOpacity style={styles.quickAccessItem} onPress={() => router.push('/timetable')} accessibilityRole="button" accessibilityLabel="Open your timetable">
                  <View style={styles.quickAccessIcon}><Ionicons name="calendar-outline" size={20} color={colors.primary} /></View>
                  <Text style={styles.quickAccessLabel}>Timetable</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickAccessItem} onPress={() => router.push('/(tabs)/learn')} accessibilityRole="button" accessibilityLabel="Open study materials">
                  <View style={styles.quickAccessIcon}><Ionicons name="book-outline" size={20} color={colors.primary} /></View>
                  <Text style={styles.quickAccessLabel}>Learning</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickAccessItem} onPress={() => router.push('/(tabs)/clubs')} accessibilityRole="button" accessibilityLabel="Explore clubs and societies">
                  <View style={styles.quickAccessIcon}><Ionicons name="people-outline" size={20} color={colors.primary} /></View>
                  <Text style={styles.quickAccessLabel}>Communities</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickAccessItem} onPress={() => router.push('/(tabs)/market')} accessibilityRole="button" accessibilityLabel="Open the student marketplace">
                  <View style={styles.quickAccessIcon}><Ionicons name="storefront-outline" size={20} color={colors.primary} /></View>
                  <Text style={styles.quickAccessLabel}>Marketplace</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.conversationPromptCard}>
              <View style={styles.conversationPromptCopy}>
                <Text style={styles.conversationPromptTitle}>Your people are here.</Text>
                <Text style={styles.conversationPromptText}>Ask a question, share an idea or tell your cohort what is happening.</Text>
              </View>
              <TouchableOpacity
                style={styles.conversationPromptButton}
                onPress={() => {
                  if (scope === 'cohort' && canPostHere) setComposeVisible(true)
                  else { setActiveGroup(null); setScope('cohort') }
                }}
                accessibilityRole="button"
                accessibilityLabel={scope === 'cohort' && canPostHere ? 'Start a conversation with your cohort' : 'Open my cohort conversations'}
              >
                <Text style={styles.conversationPromptButtonText}>{scope === 'cohort' && canPostHere ? 'Start a conversation' : 'Open my cohort'}</Text>
                <Ionicons name="arrow-forward" size={15} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.networkCard}>
            <View style={styles.networkHeadingRow}>
            <Ionicons name="git-network-outline" size={17} color={colors.primary} />
            <Text style={styles.networkHeading}>Your academic network</Text>
            </View>
            <View style={styles.networkItems}>
            {(['school', 'faculty', 'department', 'cohort'] as const).map((type) => {
            const group = groups.find((item) => item.type === type)
            const label = type === 'school' ? 'Campus' : type === 'cohort' ? 'Cohort' : type === 'faculty' ? 'Faculty' : 'Department'
            return (
            <TouchableOpacity
            key={type}
            style={[styles.networkItem, scope === (type === 'school' ? 'campus' : type) && styles.networkItemActive]}
            onPress={() => { setActiveGroup(null); setScope(type === 'school' ? 'campus' : type) }}
            accessibilityRole="button"
            accessibilityState={{ selected: scope === (type === 'school' ? 'campus' : type) }}
            accessibilityLabel={`View ${label} community`}
            >
            <Text style={[styles.networkLabel, scope === (type === 'school' ? 'campus' : type) && styles.networkLabelActive]}>{label}</Text>
            <Text style={[styles.networkValue, scope === (type === 'school' ? 'campus' : type) && styles.networkValueActive]} numberOfLines={2}>{group?.name || 'Not available'}</Text>
            {scope === (type === 'school' ? 'campus' : type) && <View style={styles.networkActiveMark} />}
            </TouchableOpacity>
            )
            })}
            </View>
            </View>
            
            <View style={styles.feedHeadingRow}>
            <Text style={styles.feedHeading}>Campus conversations</Text>
            <Text style={styles.feedSubheading}>Talk with your community</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scopeScroller} contentContainerStyle={styles.scopeContent}>
            {([
            { key: 'campus', label: 'Campus-wide', icon: 'business-outline' },
            { key: 'faculty', label: 'Faculty', icon: 'school-outline' },
            { key: 'department', label: 'Department', icon: 'people-outline' },
            { key: 'cohort', label: 'My cohort', icon: 'chatbubbles-outline' },
            ] as const).map((item) => (
            <TouchableOpacity key={item.key} style={[styles.scopeChip, scope === item.key && styles.scopeChipActive]} onPress={() => { setActiveGroup(null); setScope(item.key) }} accessibilityRole="button" accessibilityState={{ selected: scope === item.key }} accessibilityLabel={`Show ${item.label} conversations`}>
            <Ionicons name={item.icon as any} size={15} color={scope === item.key ? '#fff' : colors.textMuted} />
            <Text style={[styles.scopeChipText, scope === item.key && styles.scopeChipTextActive]}>{item.label}</Text>
            </TouchableOpacity>
            ))}
            </ScrollView>
            
            {activeGroup && <Text style={styles.activeGroupName}>{activeGroup.name}</Text>}
            {['campus', 'faculty', 'department'].includes(scope) && !canPostHere && (
            <Text style={styles.infoBanner}>Official updates in this space are published by authorised group administrators.</Text>
            )}
            <View style={styles.intelligenceSection}>
              <View style={styles.intelligenceHeadingRow}>
                <Ionicons name="calendar-outline" size={17} color={colors.primary} />
                <Text style={styles.intelligenceHeading}>Academic intelligence</Text>
                <TouchableOpacity onPress={() => router.push('/timetable')} style={styles.viewAllButton} accessibilityRole="button" accessibilityLabel="View full timetable">
                  <Text style={styles.viewAllText}>Full timetable</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                </TouchableOpacity>
              </View>
              {intelligenceLoading ? (
                <ActivityIndicator color={colors.primary} style={{ padding: 14 }} />
              ) : (
                <>
                  <View style={styles.intelligenceCard}>
                    <Text style={styles.intelligenceLabel}>TODAY&apos;S CLASSES</Text>
                    {intelligenceErrors.classes ? (
                      <View>
                        <Text style={styles.intelligenceEmpty}>Could not load your timetable. Your classes have not been verified.</Text>
                        <TouchableOpacity onPress={loadDashboardIntelligence} accessibilityRole="button"><Text style={styles.viewAllText}>Reload timetable</Text></TouchableOpacity>
                      </View>
                    ) : todayClasses.length ? todayClasses.slice(0, 3).map((entry) => (
                      <View key={entry._id} style={styles.scheduleRow}>
                        <View style={styles.scheduleTime}><Text style={styles.scheduleTimeText}>{entry.startTime}</Text></View>
                        <View style={styles.scheduleDetails}>
                          <Text style={styles.scheduleCourse}>{entry.courseCode} · {entry.courseTitle}</Text>
                          <Text style={styles.scheduleMeta}>{entry.endTime}  ·  {entry.venue}</Text>
                        </View>
                      </View>
                    )) : <Text style={styles.intelligenceEmpty}>No classes are listed for today.</Text>}
                  </View>
                  <View style={styles.intelligenceCard}>
                    <Text style={styles.intelligenceLabel}>NEXT EXAMINATION</Text>
                    {intelligenceErrors.exams ? (
                      <View>
                        <Text style={styles.intelligenceEmpty}>Could not retrieve examination information. Upcoming exams have not been verified.</Text>
                        <TouchableOpacity onPress={loadDashboardIntelligence} accessibilityRole="button"><Text style={styles.viewAllText}>Reload exam information</Text></TouchableOpacity>
                      </View>
                    ) : nextExam ? (
                      <>
                        <Text style={styles.examCourse}>{nextExam.courseCode} · {nextExam.courseTitle}</Text>
                        <Text style={styles.scheduleMeta}>{new Date(nextExam.examDate).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}  ·  {nextExam.startTime}  ·  {nextExam.venue}</Text>
                      </>
                    ) : <Text style={styles.intelligenceEmpty}>No upcoming examination is published.</Text>}
                  </View>
                </>
              )}
            </View>

            <View style={styles.intelligenceSection}>
              <View style={styles.intelligenceHeadingRow}>
                <Ionicons name="megaphone-outline" size={17} color={colors.primary} />
                <Text style={styles.intelligenceHeading}>Official university updates</Text>
              </View>
              {intelligenceErrors.announcements ? (
                <View style={styles.intelligenceCard}>
                  <Text style={styles.intelligenceEmpty}>Official updates could not be retrieved. Please try again.</Text>
                  <TouchableOpacity onPress={loadDashboardIntelligence} accessibilityRole="button"><Text style={styles.viewAllText}>Reload official updates</Text></TouchableOpacity>
                </View>
              ) : announcements.length ? announcements.map((item) => (
                <View key={item._id} style={styles.announcementCard}>
                  <Text style={styles.announcementTitle}>{item.title}</Text>
                  <Text style={styles.announcementBody} numberOfLines={3}>{item.body}</Text>
                  <Text style={styles.announcementMeta}>{item.audience === 'all' ? 'Campus-wide' : item.audience === 'level' ? 'Level-specific' : item.audience === 'faculty' ? 'Faculty' : 'Department'} · {new Date(item.createdAt).toLocaleDateString()}</Text>
                </View>
              )) : <Text style={styles.intelligenceEmpty}>No official announcements are available for your academic scope.</Text>}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.centered}>
            {feedLoading ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : feedError ? (
              <>
                <Text style={styles.emptyText}>{feedError}</Text>
                <TouchableOpacity
                  onPress={() => loadHome(scope)}
                  style={{ marginTop: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel="Reload conversations"
                >
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>
                    Reload conversations
                  </Text>
                </TouchableOpacity>
              </>
            ) : !activeGroup ? (
              <Text style={styles.emptyText}>Your membership for this community is not available. Refresh after your academic group has been assigned.</Text>
            ) : (
              <Text style={styles.emptyText}>Nothing posted here yet.</Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.postCard}>
            {item.isPinned && (
              <View style={styles.pinnedRow}>
                <Ionicons name="pin" size={12} color={colors.primary} />
                <Text style={styles.pinnedText}>Pinned</Text>
              </View>
            )}
            <View style={styles.postHeader}>
              <View style={styles.postAuthorBlock}>
                <View style={styles.postAvatar}>
                  <Text style={styles.postAvatarText}>{getInitials(item.author?.displayName)}</Text>
                </View>
                <View style={styles.postAuthorDetails}>
                  <Text style={styles.postAuthor}>{item.author?.displayName || 'FUASK Connect'}</Text>
                  <Text style={styles.postMeta} numberOfLines={1}>
                    {[item.author?.department, formatRelativeTime(item.createdAt)].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>
              {scope === 'cohort' && item.author?._id && (
                <TouchableOpacity
                  onPress={() => messageAuthor(item.author)}
                  style={styles.messageIcon}
                  accessibilityRole="button"
                  accessibilityLabel={`Message ${item.author.displayName}`}
                >
                  <Ionicons name="paper-plane-outline" size={16} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
            {item.content ? <Text style={styles.postContent}>{item.content}</Text> : null}
            {item.media?.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mediaRow}>
                {item.media.map((m, i) => (
                  <SafeRemoteImage key={i} uri={m.url} style={styles.mediaImage} />
                ))}
              </ScrollView>
            )}
            <View style={styles.postActions}>
              <TouchableOpacity style={styles.actionButton} onPress={() => handleLike(item)} accessibilityRole="button" accessibilityLabel={item.likedByMe ? 'Unlike this post' : 'Like this post'}>
                <Ionicons name={item.likedByMe ? 'heart' : 'heart-outline'} size={18} color={item.likedByMe ? colors.danger : colors.iconMuted} />
                <Text style={styles.actionText}>{item.likeCount}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={() => openComments(item)} accessibilityRole="button" accessibilityLabel={`View comments on ${item.author?.displayName || 'this'} post`}>
                <Ionicons name="chatbubble-outline" size={17} color={colors.iconMuted} />
                <Text style={styles.actionText}>Comments</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {canPostHere && (
        <TouchableOpacity style={styles.fab} onPress={() => setComposeVisible(true)} accessibilityRole="button" accessibilityLabel="Create a new post">
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      )}

      <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />

      <Modal visible={composeVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Start a conversation</Text>
              <TouchableOpacity onPress={() => setComposeVisible(false)} accessibilityRole="button" accessibilityLabel="Close new post composer">
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.composeInput}
              placeholder={`What would you like to share with ${activeGroup?.name || 'your community'}?`}
              value={composeText}
              onChangeText={setComposeText}
              multiline
            />
            {composeImages.length > 0 && (
              <ScrollView horizontal style={{ marginBottom: 12 }}>
                {composeImages.map((uri, i) => (
                  <Image key={i} source={{ uri }} style={styles.composeImagePreview} />
                ))}
              </ScrollView>
            )}
            <TouchableOpacity style={styles.attachButton} onPress={pickImages} accessibilityRole="button" accessibilityLabel="Add photos to your post">
              <Ionicons name="image-outline" size={18} color={colors.primary} />
              <Text style={styles.attachButtonText}>Add photos (up to 5)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.submitButton} onPress={handlePost} disabled={posting} accessibilityRole="button" accessibilityLabel="Publish post">
              {posting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Publish post</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={commentsVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { height: '75%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Comments</Text>
              <TouchableOpacity onPress={() => setCommentsVisible(false)} accessibilityRole="button" accessibilityLabel="Close comments">
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            {commentsLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(c) => c._id}
                ListEmptyComponent={<Text style={styles.emptyText}>No comments yet.</Text>}
                renderItem={({ item }) => (
                  <View style={styles.commentRow}>
                    <Text style={styles.commentAuthor}>{item.authorId?.displayName || 'User'}</Text>
                    <Text style={styles.commentText}>{item.content}</Text>
                  </View>
                )}
              />
            )}
            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder="Write a comment..."
                value={commentText}
                onChangeText={setCommentText}
              />
              <TouchableOpacity onPress={handleAddComment} accessibilityRole="button" accessibilityLabel="Send comment">
                <Ionicons name="send" size={22} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
    brandLockup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    notificationButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
    notificationBadge: { position: 'absolute', top: -1, right: -5, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.background },
    notificationBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
    brandMark: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    appName: { fontSize: 15, fontWeight: '800', color: colors.text, letterSpacing: -0.25 },
    appDescriptor: { fontSize: 8, fontWeight: '700', letterSpacing: 1.05, color: colors.textMuted, marginTop: 2 },
    heroWrap: { marginHorizontal: 18, marginTop: 5, marginBottom: 16, borderRadius: 22, shadowColor: '#102c24', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
    heroCard: { minHeight: 226, borderRadius: 22, paddingHorizontal: 19, paddingTop: 17, paddingBottom: 15, overflow: 'hidden' },
    heroGlow: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.07)', right: -65, top: -70 },
    heroTopline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 17 },
    heroEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    heroEyebrowText: { color: '#d9f5e7', fontSize: 8, fontWeight: '800', letterSpacing: 1.05 },
    heroDatePill: { backgroundColor: 'rgba(255,255,255,0.13)', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
    heroDateText: { color: '#f0fff6', fontSize: 10, fontWeight: '700' },
    heroGreeting: { color: '#d9f5e7', fontSize: 13, fontWeight: '500' },
    heroName: { color: '#ffffff', fontSize: 29, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7, marginTop: 1 },
    heroDescription: { color: 'rgba(255,255,255,0.82)', fontSize: 12, marginTop: 5, letterSpacing: 0.1 },
    heroIdentity: { color: '#e4f6ed', fontSize: 10, fontWeight: '600', marginTop: 9, maxWidth: '88%' },
    heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 16, marginBottom: 12 },
    heroMetrics: { flexDirection: 'row', alignItems: 'center' },
    heroMetric: { flex: 1 },
    heroMetricValue: { color: '#ffffff', fontSize: 18, fontWeight: '800' },
    heroMetricLabel: { color: '#d9f5e7', fontSize: 8, fontWeight: '700', letterSpacing: 0.55, marginTop: 2 },
    heroMetricDivider: { width: 1, height: 27, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 10 },
    heroWatermark: { position: 'absolute', right: 8, top: 52 },
    campusPulseCard: { marginHorizontal: 20, marginTop: 0, marginBottom: 18, padding: 13, borderRadius: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 11 },
    pulseIconWrap: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
    pulseCopy: { flex: 1, minWidth: 0 },
    pulseHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
    pulseHeading: { color: colors.text, fontSize: 12, fontWeight: '800', flex: 1 },
    pulseStatus: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.primarySoft },
    pulseStatusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
    pulseStatusText: { color: colors.primary, fontSize: 8, fontWeight: '800', letterSpacing: 0.6 },
    pulseMessage: { color: colors.textMuted, fontSize: 11, lineHeight: 16 },
    quickAccessSection: { marginHorizontal: 20, marginBottom: 18 },
    quickAccessHeadingRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
    quickAccessHeading: { fontSize: 14, fontWeight: '800', color: colors.text },
    quickAccessHint: { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
    quickAccessGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 9 },
    quickAccessItem: { width: '48%', flexGrow: 1, flexBasis: '46%', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', minHeight: 68, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    quickAccessIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    quickAccessLabel: { flex: 1, fontSize: 11, fontWeight: '700', color: colors.text, textAlign: 'left' },
    intelligenceSection: { marginBottom: 15 },
    intelligenceHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 9 },
    intelligenceHeading: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
    viewAllButton: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    viewAllText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
    intelligenceCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 14, marginBottom: 9 },
    intelligenceLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 0.6, marginBottom: 8 },
    scheduleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderTopColor: colors.border },
    scheduleTime: { minWidth: 58, paddingRight: 8 },
    scheduleTimeText: { color: colors.primary, fontSize: 11, fontWeight: '800' },
    scheduleDetails: { flex: 1 },
    scheduleCourse: { color: colors.text, fontSize: 12, fontWeight: '700' },
    scheduleMeta: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
    examCourse: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 3 },
    intelligenceEmpty: { color: colors.textMuted, fontSize: 12, paddingVertical: 5 },
    announcementCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 14, marginBottom: 9 },
    announcementTitle: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 5 },
    announcementBody: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
    announcementMeta: { color: colors.primary, fontSize: 10, fontWeight: '600', marginTop: 8 },
    dashboardTitle: { fontSize: 21, fontWeight: '800', color: colors.text, marginBottom: 5 },
    dashboardSubtitle: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
    conversationPromptCard: { marginHorizontal: 20, marginBottom: 18, padding: 15, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    conversationPromptCopy: { marginBottom: 12 },
    conversationPromptTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 4 },
    conversationPromptText: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
    conversationPromptButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7 },
    conversationPromptButtonText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
    networkCard: { marginHorizontal: 20, marginBottom: 18, padding: 16, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    networkHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 11 },
    networkHeading: { fontSize: 13, fontWeight: '700', color: colors.text },
    networkItems: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    networkItem: { width: '48%', minHeight: 68, padding: 11, borderRadius: 11, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: 'transparent', justifyContent: 'center' },
    networkItemActive: { backgroundColor: colors.surface, borderColor: colors.primary },
    networkLabel: { fontSize: 10, color: colors.textMuted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.45, marginBottom: 5 },
    networkLabelActive: { color: colors.primary },
    networkValue: { fontSize: 12, lineHeight: 17, color: colors.text, fontWeight: '600' },
    networkValueActive: { color: colors.primary },
    networkActiveMark: { position: 'absolute', top: 10, right: 10, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
    feedHeadingRow: { paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
    feedHeading: { fontSize: 15, fontWeight: '700', color: colors.text },
    feedSubheading: { fontSize: 11, color: colors.textMuted },
    scopeScroller: { flexGrow: 0, marginBottom: 8 },
    scopeContent: { paddingHorizontal: 20, gap: 8 },
    scopeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    scopeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    scopeChipText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
    scopeChipTextActive: { color: '#fff' },
    activeGroupName: { marginHorizontal: 20, marginBottom: 8, color: colors.textMuted, fontSize: 11, fontWeight: '600' },
    infoBanner: { fontSize: 12, color: colors.textMuted, textAlign: 'center', marginHorizontal: 20, marginBottom: 8 },
    feedList: { paddingHorizontal: 20, paddingBottom: 100 },
    emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 40 },
    postCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
    pinnedRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 4 },
    pinnedText: { fontSize: 11, color: colors.primary, fontWeight: '700' },
    postHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    postAuthorBlock: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
    postAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
    postAvatarText: { color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
    postAuthorDetails: { flex: 1, minWidth: 0 },
    postAuthor: { fontSize: 13, fontWeight: '700', color: colors.text },
    postMeta: { fontSize: 10, color: colors.textMuted, marginTop: 3 },
    messageIcon: { padding: 8, borderRadius: 18, backgroundColor: colors.surfaceAlt },
    postContent: { fontSize: 14, color: colors.text, lineHeight: 20, marginBottom: 8 },
    mediaRow: { marginBottom: 8 },
    mediaImage: { width: 140, height: 140, borderRadius: 8, marginRight: 8 },
    postActions: { flexDirection: 'row', gap: 20, marginTop: 4 },
    actionButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    actionText: { fontSize: 12, color: colors.textMuted },
    fab: { position: 'absolute', bottom: 24, right: 24, width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 4 },
    modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
    modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
    composeInput: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: 8, padding: 12, minHeight: 90, textAlignVertical: 'top', fontSize: 14, marginBottom: 12 },
    composeImagePreview: { width: 70, height: 70, borderRadius: 8, marginRight: 8 },
    attachButton: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
    attachButtonText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
    submitButton: { backgroundColor: colors.primary, borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 10 },
    submitButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
    commentRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    commentAuthor: { fontSize: 12, fontWeight: '700', color: colors.text, marginBottom: 2 },
    commentText: { fontSize: 13, color: colors.textMuted },
    commentInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
    commentInput: { flex: 1, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, fontSize: 14 }
  })
}
