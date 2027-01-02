import { useState, useEffect, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  RefreshControl, Alert, Linking, Modal, TextInput, ScrollView
} from 'react-native'
import { authStorage } from '../../utils/authStorage'
import * as DocumentPicker from 'expo-document-picker'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import api from '../../config/api'
import { useAppTheme } from '../../context/ThemeContext'


type Material = {
  _id: string
  title: string
  courseCode?: string | null
  fileUrl: string
  fileType?: string | null
  isPrivate: boolean
  scope?: 'general' | 'cohort'
  uploaderId: string
  createdAt: string
}

type GroupItem = { id: string; name: string; type: string }
type Tab = 'mine' | 'general' | 'cohort'
type ScopeChoice = 'private' | 'general' | 'cohort'
type MaterialFilter = 'all' | 'pdf' | 'document' | 'other'

export default function LearnScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<Tab>('general')
  const [materials, setMaterials] = useState<Material[]>([])
  const [groups, setGroups] = useState<GroupItem[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [groupsLoaded, setGroupsLoaded] = useState(false)
  const [groupsError, setGroupsError] = useState<string | null>(null)
  const [materialsError, setMaterialsError] = useState<string | null>(null)
  const [materialsLoading, setMaterialsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [materialFilter, setMaterialFilter] = useState<MaterialFilter>('all')

  const [uploadVisible, setUploadVisible] = useState(false)
  const [pickedFile, setPickedFile] = useState<{ uri: string; name: string; mimeType?: string } | null>(null)
  const [title, setTitle] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [scopeChoice, setScopeChoice] = useState<ScopeChoice>('general')
  const [uploading, setUploading] = useState(false)

  const cohortGroup = groups.find((g) => g.type === 'cohort') || null
  const visibleMaterials = materials.filter((item) => {
    const query = searchQuery.trim().toLowerCase()
    const matchesQuery = !query || item.title.toLowerCase().includes(query) || (item.courseCode || '').toLowerCase().includes(query)
    const type = (item.fileType || '').toLowerCase()
    const url = (item.fileUrl || '').toLowerCase().split('?')[0]
    const isPdf = type.includes('pdf') || url.endsWith('.pdf')
    const isDocument = type.includes('word') || type.includes('document') || type.includes('text')
      || ['.doc', '.docx', '.rtf', '.txt'].some((extension) => url.endsWith(extension))
    const matchesType = materialFilter === 'all'
      || (materialFilter === 'pdf' && isPdf)
      || (materialFilter === 'document' && isDocument)
      || (materialFilter === 'other' && !isPdf && !isDocument)
    return matchesQuery && matchesType
  })

  const getToken = useCallback(async () => {
    const token = await authStorage.getToken()
    if (!token) {
      router.replace('/login')
      return null
    }
    return token
  }, [router])

  const loadGroupsAndUser = useCallback(async (): Promise<GroupItem[]> => {
    const token = await getToken()
    if (!token) return []
    const user = await authStorage.getUser<{ id?: string; _id?: string }>()
    if (user) setUserId(user.id || user._id || null)
    try {
      const res = await api.get('/groups/mine', { headers: { Authorization: `Bearer ${token}` } })
      const loadedGroups: GroupItem[] = Array.isArray(res.data.data) ? res.data.data : []
      setGroups(loadedGroups)
      setGroupsError(null)
      setGroupsLoaded(true)
      return loadedGroups
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.replace('/login')
        return []
      }
      setGroupsError('We could not load your group information. Refresh to try again.')
      setGroupsLoaded(true)
      return []
    }
  }, [getToken, router])

  const loadMaterials = useCallback(async (tab: Tab, groupList: GroupItem[]) => {
    const token = await getToken()
    if (!token) return
    if (tab === 'cohort' && !groupsLoaded) return
    setMaterialsLoading(true)
    try {
      let response
      if (tab === 'mine') {
        response = await api.get('/materials/mine', { headers: { Authorization: `Bearer ${token}` } })
      } else if (tab === 'general') {
        response = await api.get('/materials/general', { headers: { Authorization: `Bearer ${token}` } })
      } else {
        const cohort = groupList.find((g) => g.type === 'cohort')
        if (!cohort) {
          setMaterials([])
          setMaterialsError(null)
          return
        }
        response = await api.get(`/materials/group/${cohort.id}`, { headers: { Authorization: `Bearer ${token}` } })
      }
      setMaterials(Array.isArray(response.data.data) ? response.data.data : [])
      setMaterialsError(null)
    } catch (err: any) {
      if (err.response?.status === 401) {
        router.replace('/login')
        return
      }
      setMaterialsError('We could not load learning materials. Check your connection and try again.')
    } finally {
      setMaterialsLoading(false)
    }
  }, [getToken, groupsLoaded, router])

  useEffect(() => {
    void loadGroupsAndUser()
  }, [loadGroupsAndUser])

  useEffect(() => {
    loadMaterials(activeTab, groups)
  }, [activeTab, groups, groupsLoaded, loadMaterials])

  async function onRefresh() {
    setRefreshing(true)
    try {
      const loadedGroups = await loadGroupsAndUser()
      await loadMaterials(activeTab, loadedGroups)
    } finally {
      setRefreshing(false)
    }
  }

  async function pickFile() {
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })
    if (result.canceled) return
    const file = result.assets[0]
    setPickedFile({ uri: file.uri, name: file.name, mimeType: file.mimeType })
  }

  async function handleUpload() {
    if (!pickedFile) {
      Alert.alert('No file selected', 'Choose a file to upload first.')
      return
    }
    if (!title.trim()) {
      Alert.alert('Title required', 'Give this material a title.')
      return
    }
    if (scopeChoice === 'cohort' && !cohortGroup) {
      Alert.alert('No cohort found', 'Could not determine your cohort group.')
      return
    }

    const token = await getToken()
    if (!token) return

    const formData = new FormData()
    formData.append('file', { uri: pickedFile.uri, name: pickedFile.name, type: pickedFile.mimeType || 'application/octet-stream' } as any)
    formData.append('title', title.trim())
    if (courseCode.trim()) formData.append('courseCode', courseCode.trim())

    if (scopeChoice === 'private') {
      formData.append('isPrivate', 'true')
    } else {
      formData.append('isPrivate', 'false')
      formData.append('scope', scopeChoice)
      if (scopeChoice === 'cohort' && cohortGroup) {
        formData.append('groupId', cohortGroup.id)
      }
    }

    setUploading(true)
    try {
      await api.post('/materials/upload', formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      })
      setUploadVisible(false)
      setPickedFile(null)
      setTitle('')
      setCourseCode('')
      const landingTab: Tab = scopeChoice === 'private' ? 'mine' : scopeChoice
      setActiveTab(landingTab)
      await loadMaterials(landingTab, groups)
    } catch (err: any) {
      Alert.alert('Upload failed', err.response?.data?.error || 'Something went wrong.')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(id: string) {
    Alert.alert('Delete material', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const token = await getToken()
          if (!token) return
          try {
            await api.delete(`/materials/${id}`, { headers: { Authorization: `Bearer ${token}` } })
            setMaterials((prev) => prev.filter((m) => m._id !== id))
          } catch {
            Alert.alert('Error', 'Could not delete this file.')
          }
        }
      }
    ])
  }


  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Learn</Text>
        <TouchableOpacity style={styles.uploadButton} onPress={() => setUploadVisible(true)}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.uploadButtonText}>Upload</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.introCard}>
        <View style={styles.introIcon}><Ionicons name="school-outline" size={23} color="#fff" /></View>
        <View style={styles.introCopy}>
          <Text style={styles.introEyebrow}>YOUR ACADEMIC SPACE</Text>
          <Text style={styles.introTitle}>Learn, share and grow</Text>
          <Text style={styles.introText}>Find study materials shared by the community or manage your own resources.</Text>
        </View>
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tabButton, activeTab === 'general' && styles.tabButtonActive]} onPress={() => setActiveTab('general')}>
          <Text style={[styles.tabText, activeTab === 'general' && styles.tabTextActive]}>General</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabButton, activeTab === 'cohort' && styles.tabButtonActive]} onPress={() => setActiveTab('cohort')}>
          <Text style={[styles.tabText, activeTab === 'cohort' && styles.tabTextActive]}>My Cohort</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabButton, activeTab === 'mine' && styles.tabButtonActive]} onPress={() => setActiveTab('mine')}>
          <Text style={[styles.tabText, activeTab === 'mine' && styles.tabTextActive]}>My Files</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search materials or course code"
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          accessibilityLabel="Search learning materials"
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')} accessibilityRole="button" accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {([
          ['all', 'All files'],
          ['pdf', 'PDF'],
          ['document', 'Documents'],
          ['other', 'Other']
        ] as [MaterialFilter, string][]).map(([value, label]) => (
          <TouchableOpacity
            key={value}
            onPress={() => setMaterialFilter(value)}
            style={[styles.filterChip, materialFilter === value && styles.filterChipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: materialFilter === value }}
          >
            <Text style={[styles.filterText, materialFilter === value && styles.filterTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {activeTab === 'cohort' && cohortGroup && !groupsError ? (
        <View style={styles.cohortInfo}>
          <Text style={styles.cohortInfoTitle}>{cohortGroup.name}</Text>
          <Text style={styles.cohortInfoText}>
            Your cohort brings together students from your department and admission year. Share course notes, past questions and other learning resources with members of this group.
          </Text>
          {!materialsLoading && !materialsError ? (
            <View style={styles.cohortResourceMeta}>
              <Ionicons name="folder-open-outline" size={14} color={colors.primary} />
              <Text style={styles.cohortResourceCount}>
                {materials.length} {materials.length === 1 ? 'shared resource' : 'shared resources'}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {activeTab === 'cohort' && groupsError ? (
        <Text style={styles.infoBanner}>{groupsError}</Text>
      ) : activeTab === 'cohort' && groupsLoaded && !cohortGroup ? (
        <Text style={styles.infoBanner}>No cohort is linked to your account yet. Contact your department if this is unexpected.</Text>
      ) : null}
      {materialsError ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorText}>{materialsError}</Text>
          <TouchableOpacity onPress={onRefresh} accessibilityRole="button">
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        data={visibleMaterials}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        ListEmptyComponent={materialsLoading ? <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} /> : materialsError || (activeTab === 'cohort' && (!groupsLoaded || groupsError)) ? undefined : <Text style={styles.emptyText}>{searchQuery || materialFilter !== 'all' ? 'No materials match your search or filter.' : 'No materials have been shared here yet.'}</Text>}
        renderItem={({ item }) => {
          const type = (item.fileType || '').toLowerCase()
          const url = (item.fileUrl || '').toLowerCase().split('?')[0]
          const isPdf = type.includes('pdf') || url.endsWith('.pdf')
          const isDocument = type.includes('word') || type.includes('document') || type.includes('text')
            || ['.doc', '.docx', '.rtf', '.txt'].some((extension) => url.endsWith(extension))
          const fileLabel = isPdf ? 'PDF' : isDocument ? 'DOCUMENT' : 'FILE'
          const fileIcon = isPdf ? 'document-text-outline' : isDocument ? 'reader-outline' : 'attach-outline'
          const uploadedDate = item.createdAt ? new Date(item.createdAt) : null
          const dateLabel = uploadedDate && !Number.isNaN(uploadedDate.getTime())
            ? uploadedDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
            : 'Shared resource'

          return (
            <View style={styles.card}>
              <View style={styles.cardIconWrap}>
                <Ionicons name={fileIcon} size={22} color={colors.primary} />
              </View>
              <View style={styles.cardMain}>
                <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                <View style={styles.cardMetaRow}>
                  <Text style={styles.fileTypeLabel}>{fileLabel}</Text>
                  {item.courseCode ? <Text style={styles.cardSubtitle} numberOfLines={1}>{item.courseCode}</Text> : null}
                </View>
                <Text style={styles.cardDate}>{dateLabel}</Text>
              </View>
              <TouchableOpacity
                onPress={() => Linking.openURL(item.fileUrl)}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel={`Download ${item.title}`}
              >
                <Ionicons name="download-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
              {item.uploaderId === userId && (
                <TouchableOpacity
                  onPress={() => handleDelete(item._id)}
                  style={styles.iconButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${item.title}`}
                >
                  <Ionicons name="trash-outline" size={20} color={colors.danger} />
                </TouchableOpacity>
              )}
            </View>
          )
        }}
      />

      <Modal visible={uploadVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upload Material</Text>
              <TouchableOpacity onPress={() => setUploadVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <TouchableOpacity style={styles.filePicker} onPress={pickFile}>
                <Ionicons name="attach-outline" size={20} color={colors.primary} />
                <Text style={styles.filePickerText} numberOfLines={1}>
                  {pickedFile ? pickedFile.name : 'Choose a file'}
                </Text>
              </TouchableOpacity>

              <TextInput style={styles.input} placeholder="Title" value={title} onChangeText={setTitle} />
              <TextInput style={styles.input} placeholder="Course code (optional)" value={courseCode} onChangeText={setCourseCode} autoCapitalize="characters" />

              <Text style={styles.scopeLabel}>Who can see this?</Text>
              <View style={styles.scopeRow}>
                <TouchableOpacity
                  style={[styles.scopeChip, scopeChoice === 'private' && styles.scopeChipActive]}
                  onPress={() => setScopeChoice('private')}
                >
                  <Text style={[styles.scopeChipText, scopeChoice === 'private' && styles.scopeChipTextActive]}>Only Me</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.scopeChip, scopeChoice === 'general' && styles.scopeChipActive]}
                  onPress={() => setScopeChoice('general')}
                >
                  <Text style={[styles.scopeChipText, scopeChoice === 'general' && styles.scopeChipTextActive]}>Everyone</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.scopeChip, scopeChoice === 'cohort' && styles.scopeChipActive, !cohortGroup && styles.scopeChipDisabled]}
                  onPress={() => cohortGroup && setScopeChoice('cohort')}
                  disabled={!cohortGroup}
                >
                  <Text style={[styles.scopeChipText, scopeChoice === 'cohort' && styles.scopeChipTextActive]}>My Cohort</Text>
                </TouchableOpacity>
              </View>
              {scopeChoice === 'cohort' && cohortGroup && (
                <Text style={styles.scopeHint}>Only members of {cohortGroup.name} will see this.</Text>
              )}
              {scopeChoice === 'general' && (
                <Text style={styles.scopeHint}>Visible to every verified FUASK Connect user.</Text>
              )}

              <TouchableOpacity style={styles.submitButton} onPress={handleUpload} disabled={uploading}>
                {uploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Upload</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 12 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  uploadButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, gap: 4 },
  uploadButtonText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  introCard: { marginHorizontal: 20, marginTop: 4, marginBottom: 14, padding: 16, borderRadius: 17, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 12 },
  introIcon: { width: 43, height: 43, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  introCopy: { flex: 1 },
  introEyebrow: { color: '#d9f5e7', fontSize: 8, fontWeight: '800', letterSpacing: 1.1, marginBottom: 4 },
  introTitle: { color: '#fff', fontSize: 16, fontWeight: '800', marginBottom: 3 },
  introText: { color: 'rgba(255,255,255,0.84)', fontSize: 10, lineHeight: 15 },
  tabRow: { flexDirection: 'row', marginHorizontal: 20, backgroundColor: colors.surfaceAlt, borderRadius: 10, padding: 4, marginBottom: 12 },
  tabButton: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  tabButtonActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  tabTextActive: { color: '#fff' },
  cohortInfo: { marginHorizontal: 20, marginBottom: 10, padding: 12, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  cohortInfoTitle: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 4 },
  cohortInfoText: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  cohortResourceMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  cohortResourceCount: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  searchWrap: { marginHorizontal: 20, marginBottom: 9, paddingHorizontal: 12, height: 44, borderRadius: 11, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, minWidth: 0, color: colors.text, fontSize: 12, paddingVertical: 0 },
  filterRow: { paddingHorizontal: 20, paddingBottom: 12, gap: 7 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
  filterTextActive: { color: '#fff' },
  infoBanner: { fontSize: 12, color: colors.textMuted, textAlign: 'center', marginHorizontal: 20, marginBottom: 8 },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 60 },
  errorBanner: { marginHorizontal: 20, marginBottom: 10, padding: 12, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 10 },
  errorText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 18 },
  retryText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 14, padding: 13, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  cardIconWrap: { width: 42, height: 46, borderRadius: 10, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  cardMain: { flex: 1, minWidth: 0 },
  cardTitle: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: colors.text },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7, marginTop: 5 },
  fileTypeLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.4, color: colors.primary, backgroundColor: colors.surfaceAlt, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5, overflow: 'hidden' },
  cardSubtitle: { fontSize: 10, color: colors.textMuted, fontWeight: '600' },
  cardDate: { fontSize: 10, color: colors.textMuted, marginTop: 5 },
  iconButton: { padding: 7, marginLeft: 3 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  filePicker: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', borderRadius: 10, padding: 14, marginBottom: 14, gap: 8 },
  filePickerText: { flex: 1, fontSize: 13, color: colors.textMuted },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 14 },
  scopeLabel: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 8 },
  scopeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  scopeChip: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingVertical: 8, alignItems: 'center' },
  scopeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  scopeChipDisabled: { opacity: 0.4 },
  scopeChipText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  scopeChipTextActive: { color: '#fff' },
  scopeHint: { fontSize: 11, color: colors.textMuted, marginBottom: 16 },
  submitButton: { backgroundColor: colors.primary, borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 4, marginBottom: 20 },
  submitButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 }
  })
}
