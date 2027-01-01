import { useAppTheme } from '../../context/ThemeContext'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { authStorage } from '../../utils/authStorage'
import * as DocumentPicker from 'expo-document-picker'
import { Ionicons } from '@expo/vector-icons'
import api from '../../config/api'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L']

type ClassItem = { _id: string; level: string; courseCode: string; courseTitle: string; dayOfWeek: string; startTime: string; endTime: string; venue: string; lecturerName?: string }
type ExamItem = { _id: string; level: string; courseCode: string; courseTitle: string; examDate: string; startTime: string; endTime: string; venue: string }
type DocItem = { _id: string; level: string; fileUrl: string; updatedAt?: string }

export default function HODTimetableScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [exams, setExams] = useState<ExamItem[]>([])
  const [documents, setDocuments] = useState<DocItem[]>([])
  const [level, setLevel] = useState('100L')
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [editingClassId, setEditingClassId] = useState<string | null>(null)
  const [courseCode, setCourseCode] = useState('')
  const [courseTitle, setCourseTitle] = useState('')
  const [day, setDay] = useState('Monday')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [venue, setVenue] = useState('')
  const [lecturerName, setLecturerName] = useState('')
  const [examDate, setExamDate] = useState('')
  const [examStart, setExamStart] = useState('09:00')
  const [examEnd, setExamEnd] = useState('11:00')
  const [examVenue, setExamVenue] = useState('')
  const [examCode, setExamCode] = useState('')
  const [examTitle, setExamTitle] = useState('')
  const [section, setSection] = useState<'classes' | 'exams' | 'documents'>('classes')

  const tokenHeaders = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return null }
    return { Authorization: `Bearer ${token}` }
  }, [router])

  const load = useCallback(async () => {
    const headers = await tokenHeaders()
    if (!headers) return
    const res = await api.get('/timetable-admin/overview', { headers })
    setClasses(res.data.data?.classes || [])
    setExams(res.data.data?.exams || [])
    setDocuments(res.data.data?.documents || [])
  }, [tokenHeaders])

  useEffect(() => { load().catch(() => Alert.alert('Error', 'Could not load timetable management data')).finally(() => setLoading(false)) }, [load])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try { await action(); await load() } catch (error: any) { Alert.alert('Action failed', error?.response?.data?.error || 'Please try again.') } finally { setBusy(false) }
  }

  async function addClass() {
    if (!courseCode.trim() || !courseTitle.trim() || !venue.trim()) return Alert.alert('Missing fields', 'Course code, title and venue are required.')
    await run(async () => {
      const headers = await tokenHeaders(); if (!headers) return
      const payload = { level, courseCode: courseCode.trim(), courseTitle: courseTitle.trim(), dayOfWeek: day, startTime, endTime, venue: venue.trim(), lecturerName: lecturerName.trim() }
      if (editingClassId) {
        await api.patch(`/timetable-admin/classes/${editingClassId}`, payload, { headers })
      } else {
        await api.post('/timetable-admin/classes', payload, { headers })
      }
      setEditingClassId(null); setCourseCode(''); setCourseTitle(''); setVenue(''); setLecturerName('')
    })
  }

  function editClass(item: ClassItem) {
    setEditingClassId(item._id)
    setLevel(item.level)
    setCourseCode(item.courseCode)
    setCourseTitle(item.courseTitle)
    setDay(item.dayOfWeek)
    setStartTime(item.startTime)
    setEndTime(item.endTime)
    setVenue(item.venue)
    setLecturerName(item.lecturerName || '')
    setSection('classes')
  }

  function cancelEdit() {
    setEditingClassId(null)
    setCourseCode('')
    setCourseTitle('')
    setVenue('')
    setLecturerName('')
  }

  async function removeClass(id: string) {
    Alert.alert('Remove class?', 'This removes the published class from the department timetable.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => run(async () => { const headers = await tokenHeaders(); if (headers) await api.delete(`/timetable-admin/classes/${id}`, { headers }) }) }
    ])
  }

  async function addExam() {
    if (!examCode.trim() || !examTitle.trim() || !examDate.trim() || !examVenue.trim()) return Alert.alert('Missing fields', 'Complete all exam fields.')
    await run(async () => {
      const headers = await tokenHeaders(); if (!headers) return
      await api.post('/timetable-admin/exams', { level, courseCode: examCode.trim(), courseTitle: examTitle.trim(), examDate: examDate.trim(), startTime: examStart, endTime: examEnd, venue: examVenue.trim() }, { headers })
      setExamCode(''); setExamTitle(''); setExamDate(''); setExamVenue('')
    })
  }

  async function uploadDocument() {
    const picked = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true })
    if (picked.canceled || !picked.assets?.[0]) return
    const asset = picked.assets[0]
    await run(async () => {
      const headers = await tokenHeaders(); if (!headers) return
      const form = new FormData()
      form.append('level', level)
      form.append('file', { uri: asset.uri, name: asset.name || `timetable-${level}.pdf`, type: 'application/pdf' } as any)
      await api.post('/timetable-admin/document', form, { headers: { ...headers, 'Content-Type': 'multipart/form-data' } })
    })
  }

  const visibleClasses = useMemo(() => classes.filter(item => item.level === level), [classes, level])
  const visibleExams = useMemo(() => exams.filter(item => item.level === level), [exams, level])
  const visibleDoc = documents.find(item => item.level === level)

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={section === 'classes' ? visibleClasses : section === 'exams' ? visibleExams : []}
      keyExtractor={(item: any) => item._id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); try { await load() } finally { setRefreshing(false) } }} colors={[colors.primary]} />}
      ListHeaderComponent={
        <View>
          <TouchableOpacity style={styles.back} onPress={() => router.back()}><Ionicons name="arrow-back" size={20} color={colors.primary} /><Text style={styles.backText}>Back</Text></TouchableOpacity>
          <Text style={styles.title}>Timetable Publisher</Text>
          <Text style={styles.subtitle}>Manage and publish your department&apos;s academic schedule.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.levels}>{LEVELS.map(item => <TouchableOpacity key={item} style={[styles.levelChip, level === item && styles.levelChipActive]} onPress={() => setLevel(item)}><Text style={[styles.levelText, level === item && styles.levelTextActive]}>{item}</Text></TouchableOpacity>)}</ScrollView>
          <View style={styles.tabs}>{(['classes', 'exams', 'documents'] as const).map(item => <TouchableOpacity key={item} style={[styles.tab, section === item && styles.tabActive]} onPress={() => setSection(item)}><Text style={[styles.tabText, section === item && styles.tabTextActive]}>{item === 'classes' ? 'Classes' : item === 'exams' ? 'Exams' : 'Official PDF'}</Text></TouchableOpacity>)}</View>
          {section === 'classes' && <View style={styles.card}>
            <Text style={styles.cardTitle}>{editingClassId ? 'Edit class' : 'Add class'} · {level}</Text>
            <TextInput style={styles.input} placeholder="Course code" value={courseCode} onChangeText={setCourseCode} autoCapitalize="characters" />
            <TextInput style={styles.input} placeholder="Course title" value={courseTitle} onChangeText={setCourseTitle} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>{DAYS.map(item => <TouchableOpacity key={item} style={[styles.smallChip, day === item && styles.smallChipActive]} onPress={() => setDay(item)}><Text style={[styles.smallChipText, day === item && styles.smallChipTextActive]}>{item.slice(0, 3)}</Text></TouchableOpacity>)}</ScrollView>
            <View style={styles.row}><TextInput style={[styles.input, styles.half]} placeholder="Start 09:00" value={startTime} onChangeText={setStartTime} /><TextInput style={[styles.input, styles.half]} placeholder="End 10:00" value={endTime} onChangeText={setEndTime} /></View>
            <TextInput style={styles.input} placeholder="Venue" value={venue} onChangeText={setVenue} />
            <TextInput style={styles.input} placeholder="Lecturer (optional)" value={lecturerName} onChangeText={setLecturerName} />
            <View style={styles.row}><TouchableOpacity style={[styles.primary, { flex: 1 }]} disabled={busy} onPress={addClass}><Text style={styles.primaryText}>{busy ? 'Saving…' : editingClassId ? 'Save Changes' : 'Publish Class'}</Text></TouchableOpacity>{editingClassId && <TouchableOpacity style={styles.cancelEdit} onPress={cancelEdit}><Text style={styles.cancelEditText}>Cancel</Text></TouchableOpacity>}</View>
          </View>}
          {section === 'exams' && <View style={styles.card}>
            <Text style={styles.cardTitle}>Add exam · {level}</Text>
            <TextInput style={styles.input} placeholder="Course code" value={examCode} onChangeText={setExamCode} autoCapitalize="characters" />
            <TextInput style={styles.input} placeholder="Course title" value={examTitle} onChangeText={setExamTitle} />
            <TextInput style={styles.input} placeholder="Date YYYY-MM-DD" value={examDate} onChangeText={setExamDate} />
            <View style={styles.row}><TextInput style={[styles.input, styles.half]} placeholder="Start 09:00" value={examStart} onChangeText={setExamStart} /><TextInput style={[styles.input, styles.half]} placeholder="End 11:00" value={examEnd} onChangeText={setExamEnd} /></View>
            <TextInput style={styles.input} placeholder="Exam venue" value={examVenue} onChangeText={setExamVenue} />
            <TouchableOpacity style={styles.primary} disabled={busy} onPress={addExam}><Text style={styles.primaryText}>{busy ? 'Saving…' : 'Publish Exam'}</Text></TouchableOpacity>
          </View>}
          {section === 'documents' && <View style={styles.card}>
            <Text style={styles.cardTitle}>Official timetable PDF · {level}</Text>
            <Text style={styles.help}>{visibleDoc ? 'A document is already published for this level. Uploading another PDF replaces the active document.' : 'Upload the official PDF students should see for this level.'}</Text>
            <TouchableOpacity style={styles.upload} disabled={busy} onPress={uploadDocument}><Ionicons name="cloud-upload-outline" size={22} color={colors.primary} /><Text style={styles.uploadText}>{busy ? 'Uploading…' : visibleDoc ? 'Replace Official PDF' : 'Upload Official PDF'}</Text></TouchableOpacity>
            {visibleDoc && <Text style={styles.success}>Published document available for {level}.</Text>}
          </View>}
          <Text style={styles.listTitle}>{section === 'classes' ? `Published classes · ${level}` : section === 'exams' ? `Published exams · ${level}` : 'Document status'}</Text>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>{section === 'documents' ? (visibleDoc ? 'Official PDF is published above.' : 'No official PDF published for this level.') : section === 'classes' ? 'No classes published for this level.' : 'No exams published for this level.'}</Text>}
      renderItem={({ item }: any) => section === 'classes' ? <View style={styles.item}><View style={styles.itemMain}><Text style={styles.code}>{item.courseCode}</Text><Text style={styles.itemTitle}>{item.courseTitle}</Text><Text style={styles.meta}>{item.dayOfWeek} · {item.startTime}–{item.endTime} · {item.venue}</Text>{item.lecturerName ? <Text style={styles.meta}>{item.lecturerName}</Text> : null}</View><View style={styles.itemActions}><TouchableOpacity onPress={() => editClass(item)} accessibilityRole="button" accessibilityLabel={`Edit ${item.courseCode}`}><Ionicons name="create-outline" size={20} color={colors.primary} /></TouchableOpacity><TouchableOpacity onPress={() => removeClass(item._id)} accessibilityRole="button" accessibilityLabel={`Remove ${item.courseCode}`}><Ionicons name="trash-outline" size={20} color="#c0392b" /></TouchableOpacity></View></View> : <View style={styles.item}><View style={styles.itemMain}><Text style={styles.code}>{item.courseCode}</Text><Text style={styles.itemTitle}>{item.courseTitle}</Text><Text style={styles.meta}>{new Date(item.examDate).toLocaleDateString()} · {item.startTime}–{item.endTime} · {item.venue}</Text></View><TouchableOpacity onPress={() => run(async () => { const headers = await tokenHeaders(); if (headers) await api.delete(`/timetable-admin/exams/${item._id}`, { headers }) })} accessibilityLabel={`Remove ${item.courseCode} exam`}><Ionicons name="trash-outline" size={20} color="#c0392b" /></TouchableOpacity></View>}
    />
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 14 },
  backText: { color: colors.primary, fontWeight: '600' },
  title: { fontSize: 25, fontWeight: '800', color: colors.text },
  subtitle: { color: colors.textMuted, marginTop: 5, marginBottom: 16, lineHeight: 20 },
  levels: { gap: 8, paddingBottom: 14 },
  levelChip: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.surface },
  levelChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  levelText: { color: colors.text, fontWeight: '700', fontSize: 12 },
  levelTextActive: { color: '#fff' },
  tabs: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: 10, padding: 3, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: 12, fontWeight: '700', color: '#687078' },
  tabTextActive: { color: colors.primary },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 18 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 12 },
  help: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginBottom: 14 },
  input: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 11, marginBottom: 10, fontSize: 14, color: colors.text },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  smallChip: { borderWidth: 1, borderColor: '#ddd', borderRadius: 15, paddingHorizontal: 11, paddingVertical: 7, marginRight: 6, marginBottom: 10 },
  smallChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  smallChipText: { fontSize: 11, color: colors.textMuted, fontWeight: '700' },
  smallChipTextActive: { color: colors.primary },
  primary: { backgroundColor: colors.primary, borderRadius: 9, alignItems: 'center', paddingVertical: 13, marginTop: 2 },
  primaryText: { color: '#fff', fontWeight: '800' },
  upload: { borderWidth: 1, borderColor: '#b9d8c3', borderStyle: 'dashed', borderRadius: 10, padding: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 },
  uploadText: { color: colors.primary, fontWeight: '800' },
  success: { color: colors.primary, fontSize: 12, marginTop: 10, textAlign: 'center' },
  listTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 9 },
  item: { backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 9, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center' },
  itemMain: { flex: 1, paddingRight: 10 },
  itemActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  cancelEdit: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 14, justifyContent: 'center', marginTop: 2 },
  cancelEditText: { color: colors.textMuted, fontWeight: '700', fontSize: 12 },
  code: { color: colors.primary, fontWeight: '800', fontSize: 12 },
  itemTitle: { color: colors.text, fontWeight: '700', marginTop: 2 },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  empty: { color: '#8a8f94', textAlign: 'center', paddingVertical: 25, lineHeight: 19 }
  })
}
