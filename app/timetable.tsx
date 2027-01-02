import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Stack } from 'expo-router'
import { authStorage } from '../utils/authStorage'
import { Ionicons } from '@expo/vector-icons'
import api from '../config/api'
import { useAppTheme } from '../context/ThemeContext'
import FeatureHeader from '../components/FeatureHeader'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

type ClassEntry = {
  _id: string
  courseCode: string
  courseTitle: string
  dayOfWeek: string
  startTime: string
  endTime: string
  venue: string
  lecturerName?: string
}

type ExamEntry = {
  id: string
  courseCode: string
  courseTitle: string
  examDate: string
  startTime: string
  endTime: string
  venue: string
  urgency: 'past' | 'red' | 'yellow' | 'green'
}

type TimetableDocument = { fileUrl?: string }
type ResourceErrors = { classes: string | null; exams: string | null; document: string | null }

async function getToken() {
  return authStorage.getToken()
}

function getHttpStatus(error: unknown) {
  return (error as { response?: { status?: number } })?.response?.status
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

export default function TimetableScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const [classes, setClasses] = useState<ClassEntry[]>([])
  const [exams, setExams] = useState<ExamEntry[]>([])
  const [document, setDocument] = useState<TimetableDocument | null>(null)
  const [errors, setErrors] = useState<ResourceErrors>({ classes: null, exams: null, document: null })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedDay, setSelectedDay] = useState('Monday')

  const load = useCallback(async () => {
    let token: string | null = null
    try {
      token = await getToken()
    } catch {
      const message = 'Your saved session could not be read. Sign in again, then return to your timetable.'
      setErrors({ classes: message, exams: message, document: message })
      return
    }

    if (!token) {
      const message = 'Your session is unavailable. Sign in again to load your timetable.'
      setErrors({ classes: message, exams: message, document: message })
      return
    }

    const headers = { Authorization: `Bearer ${token}` }
    const [classRes, examRes, documentRes] = await Promise.allSettled([
      api.get('/timetable/mine', { headers }),
      api.get('/timetable/exams/mine', { headers }),
      api.get('/timetable/document/mine', { headers })
    ])

    setErrors((current) => {
      const next = { ...current }
      if (classRes.status === 'fulfilled') next.classes = null
      else next.classes = 'Classes could not be loaded. Check your connection and retry.'
      if (examRes.status === 'fulfilled') next.exams = null
      else next.exams = 'Exam information could not be loaded. Check your connection and retry.'
      if (documentRes.status === 'fulfilled' || (documentRes.status === 'rejected' && getHttpStatus(documentRes.reason) === 404)) {
        next.document = null
      } else {
        next.document = 'The official timetable document could not be checked. Retry to confirm its status.'
      }
      return next
    })

    // Keep the last successfully loaded data when a refresh fails. A network
    // failure must never be presented as a genuinely empty schedule.
    if (classRes.status === 'fulfilled') {
      setClasses(Array.isArray(classRes.value.data?.data) ? classRes.value.data.data : [])
    }
    if (examRes.status === 'fulfilled') {
      setExams(Array.isArray(examRes.value.data?.data) ? examRes.value.data.data : [])
    }
    if (documentRes.status === 'fulfilled') {
      setDocument(documentRes.value.data?.data || null)
    } else if (getHttpStatus(documentRes.reason) === 404) {
      setDocument(null) // The API uses 404 when no official PDF has been uploaded.
    }
  }, [])

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [load])

  async function refresh() {
    setRefreshing(true)
    try {
      await load()
    } finally {
      setRefreshing(false)
    }
  }

  const dayClasses = useMemo(
    () => classes.filter((entry) => entry.dayOfWeek.toLowerCase() === selectedDay.toLowerCase()),
    [classes, selectedDay]
  )

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Timetable' }} />
      <FeatureHeader title="Timetable" fallbackHref="/home" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />}
      >
        <View style={styles.hero}>
          <View style={styles.heroIcon}><Ionicons name="calendar-outline" size={24} color="#fff" /></View>
          <View style={styles.heroCopy}>
            <Text style={styles.title}>My Timetable</Text>
            <Text style={styles.subtitle}>Your department and level schedule</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow}>
          {DAYS.map((day) => (
            <TouchableOpacity
              key={day}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedDay === day }}
              style={[styles.dayButton, selectedDay === day && styles.dayButtonActive]}
              onPress={() => setSelectedDay(day)}
            >
              <Text style={[styles.dayText, selectedDay === day && styles.dayTextActive]}>{day.slice(0, 3)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>{selectedDay}</Text>
        {errors.classes ? (
          <ResourceErrorCard message={errors.classes} styles={styles} onRetry={refresh} />
        ) : dayClasses.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-clear-outline" size={28} color={colors.iconMuted} />
            <Text style={styles.emptyTitle}>No classes scheduled</Text>
            <Text style={styles.emptyText}>There are no timetable entries for {selectedDay}.</Text>
          </View>
        ) : dayClasses.map((entry) => (
          <View style={styles.classCard} key={entry._id}>
            <View style={styles.timeColumn}>
              <Text style={styles.time}>{entry.startTime}</Text>
              <Text style={styles.timeDivider}>—</Text>
              <Text style={styles.time}>{entry.endTime}</Text>
            </View>
            <View style={styles.classMain}>
              <Text style={styles.courseCode}>{entry.courseCode}</Text>
              <Text style={styles.courseTitle}>{entry.courseTitle}</Text>
              <View style={styles.metaRow}>
                <Ionicons name="location-outline" size={15} color={colors.iconMuted} />
                <Text style={styles.metaText}>{entry.venue}</Text>
              </View>
              {!!entry.lecturerName && (
                <View style={styles.metaRow}>
                  <Ionicons name="person-outline" size={15} color={colors.iconMuted} />
                  <Text style={styles.metaText}>{entry.lecturerName}</Text>
                </View>
              )}
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Upcoming Exams</Text>
        {errors.exams ? (
          <ResourceErrorCard message={errors.exams} styles={styles} onRetry={refresh} />
        ) : exams.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={28} color={colors.iconMuted} />
            <Text style={styles.emptyTitle}>No exams scheduled</Text>
            <Text style={styles.emptyText}>Your department has not published an exam schedule for your level yet.</Text>
          </View>
        ) : exams.map((exam) => (
          <View style={styles.examCard} key={String(exam.id)}>
            <View style={styles.examTop}>
              <Text style={styles.courseCode}>{exam.courseCode}</Text>
              <View style={[styles.urgency, exam.urgency === 'red' && styles.urgencyRed, exam.urgency === 'yellow' && styles.urgencyYellow]}>
                <Text style={styles.urgencyText}>{exam.urgency === 'past' ? 'Past' : exam.urgency === 'red' ? 'Soon' : exam.urgency === 'yellow' ? 'This week' : 'Upcoming'}</Text>
              </View>
            </View>
            <Text style={styles.courseTitle}>{exam.courseTitle}</Text>
            <View style={styles.metaRow}><Ionicons name="calendar-outline" size={15} color={colors.iconMuted} /><Text style={styles.metaText}>{formatDate(exam.examDate)}</Text></View>
            <View style={styles.metaRow}><Ionicons name="time-outline" size={15} color={colors.iconMuted} /><Text style={styles.metaText}>{exam.startTime} — {exam.endTime}</Text></View>
            <View style={styles.metaRow}><Ionicons name="location-outline" size={15} color={colors.iconMuted} /><Text style={styles.metaText}>{exam.venue}</Text></View>
          </View>
        ))}

        {errors.document ? (
          <View style={styles.documentError}>
            <Text style={styles.documentErrorText}>{errors.document}</Text>
            <TouchableOpacity onPress={refresh} accessibilityRole="button">
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : document?.fileUrl ? (
          <TouchableOpacity style={styles.documentButton} onPress={() => Linking.openURL(document.fileUrl!)} accessibilityRole="button">
            <Ionicons name="document-attach-outline" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.documentTitle}>Official timetable document</Text>
              <Text style={styles.documentText}>Open the latest document uploaded by your department.</Text>
            </View>
            <Ionicons name="open-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  )
}

function ResourceErrorCard({ message, styles, onRetry }: {
  message: string
  styles: ReturnType<typeof createStyles>
  onRetry: () => void
}) {
  return (
    <View style={styles.errorCard}>
      <Ionicons name="cloud-offline-outline" size={24} color={stylesErrorColor} />
      <Text style={styles.errorTitle}>Unable to load this information</Text>
      <Text style={styles.emptyText}>{message}</Text>
      <TouchableOpacity onPress={onRetry} accessibilityRole="button" style={styles.retryButton}>
        <Text style={styles.retryText}>Retry</Text>
      </TouchableOpacity>
    </View>
  )
}

const stylesErrorColor = '#B45309'

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
    content: { padding: 20, paddingBottom: 40 },
    hero: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
    heroIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    heroCopy: { flex: 1 },
    title: { fontSize: 21, fontWeight: '800', color: colors.text },
    subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 3 },
    dayRow: { gap: 8, paddingBottom: 8 },
    dayButton: { minWidth: 58, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
    dayButtonActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    dayText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
    dayTextActive: { color: '#fff' },
    sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 18, marginBottom: 10 },
    classCard: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
    timeColumn: { width: 70, borderRightWidth: 1, borderRightColor: colors.border, marginRight: 14, justifyContent: 'center' },
    time: { fontSize: 12, fontWeight: '700', color: colors.primary },
    timeDivider: { color: colors.textMuted, fontSize: 10, marginVertical: 2 },
    classMain: { flex: 1 },
    courseCode: { fontSize: 14, fontWeight: '800', color: colors.primary },
    courseTitle: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 3, marginBottom: 8 },
    metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 },
    metaText: { flex: 1, fontSize: 12, color: colors.textMuted },
    emptyCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
    emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 8 },
    emptyText: { fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 5, lineHeight: 18 },
    errorCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: colors.warningSoft, marginBottom: 10 },
    errorTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 8 },
    retryButton: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 18, borderRadius: 10, backgroundColor: colors.primary },
    retryText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    documentError: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.warningSoft, borderRadius: 14, padding: 14, marginTop: 8 },
    documentErrorText: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
    examCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
    examTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    urgency: { backgroundColor: colors.successSoft, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 },
    urgencyRed: { backgroundColor: colors.dangerSoft },
    urgencyYellow: { backgroundColor: colors.warningSoft },
    urgencyText: { fontSize: 10, fontWeight: '800', color: colors.text },
    documentButton: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginTop: 8, borderWidth: 1, borderColor: colors.border },
    documentTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    documentText: { fontSize: 11, color: colors.textMuted, marginTop: 3 }
  })
}
