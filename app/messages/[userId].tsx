import { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, RefreshControl, Modal, Image } from 'react-native'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { authStorage } from '../../utils/authStorage'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import * as DocumentPicker from 'expo-document-picker'
import { decodeBase64, encodeBase64 } from 'tweetnacl-util'
import { File, Paths } from 'expo-file-system'
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio'
import api from '../../config/api'
import { ensureKeysRegistered, getOrCreateKeyPair, getTheirPublicKey, encryptForBoth, decryptMessage, encryptBytesForBoth, decryptBytes } from '../../utils/e2e'
import { useAppTheme } from '../../context/ThemeContext'

type Message = { _id: string; senderId: string; receiverId: string; ciphertext: string; nonce: string; senderCiphertext?: string | null; senderNonce?: string | null; createdAt: string; kind?: 'text' | 'attachment'; attachmentId?: string; fileName?: string; mimeType?: string; fileSize?: number; mediaKind?: 'image' | 'file' | 'voice'; durationMs?: number }
type DisplayMessage = Message & { plainText: string; decryptionFailed?: boolean; imageDataUri?: string; audioDataUri?: string; gifUrl?: string }
type GifResult = { id: string; title: string; url: string; previewUrl: string }

// Keep wall-clock reads behind a module-level helper so render purity checks
// do not mistake event-handler timing reads for render-time side effects.
const getTimestamp = () => Date.now()

export default function ConversationScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const { userId, name } = useLocalSearchParams<{ userId: string; name?: string }>()
  const router = useRouter()
  const listRef = useRef<FlatList>(null)
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY)
  const recorderState = useAudioRecorderState(recorder)
  const recordingStartedAt = useRef<number | null>(null)

  useEffect(() => () => { void recorder.stop().catch(() => undefined) }, [recorder])
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [myId, setMyId] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [sending, setSending] = useState(false)
  const [mediaSending, setMediaSending] = useState(false)
  const [stickersOpen, setStickersOpen] = useState(false)
  const [gifOpen, setGifOpen] = useState(false)
  const [gifQuery, setGifQuery] = useState('')
  const [gifResults, setGifResults] = useState<GifResult[]>([])
  const [gifLoading, setGifLoading] = useState(false)
  const [secureReady, setSecureReady] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [blockLoading, setBlockLoading] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportMessage, setReportMessage] = useState<DisplayMessage | null>(null)
  const [reportReason, setReportReason] = useState('Harassment or abuse')
  const [reportContent, setReportContent] = useState('')
  const [reporting, setReporting] = useState(false)

  const getToken = async () => {
    const token = await authStorage.getToken()
    if (!token) { router.replace('/login'); return null }
    return token
  }

  const loadThread = useCallback(async () => {
    const token = await getToken(); if (!token || !userId) return
    const pair = await getOrCreateKeyPair(myId!, token)
    await ensureKeysRegistered(token, myId!)

    try {
      const blockRes = await api.get(`/messages/${userId}/block`, { headers: { Authorization: `Bearer ${token}` } })
      setBlocked(Boolean(blockRes.data?.data?.blocked))
    } catch {
      // Block status is auxiliary; the conversation can still load.
    }
    const theirPublicKey = await getTheirPublicKey(userId!, token)
    if (!theirPublicKey) { setSecureReady(false); return }
    setSecureReady(true)
    const res = await api.get(`/messages/${userId}`, { headers: { Authorization: `Bearer ${token}` } })
    const raw: Message[] = res.data.data || []
    const hydrated = await Promise.all(raw.map(async message => {
      const mine = message.senderId.toString() === myId
      if (message.kind === 'attachment' && message.mediaKind === 'file') {
        return { ...message, plainText: message.fileName || 'Attachment' }
      }
      if (message.kind === 'attachment' && message.attachmentId) {
        try {
          const mediaRes = await api.get(`/messages/attachments/${message.attachmentId}`, { headers: { Authorization: `Bearer ${token}` } })
          const media = mediaRes.data.data
          const bytes = decryptBytes(media.ciphertext, media.nonce, mine ? pair.publicKey : theirPublicKey, pair.secretKey)
          if (!bytes) throw new Error('Unable to decrypt attachment')
          return { ...message, plainText: media.fileName || 'Attachment', imageDataUri: media.mediaKind === 'image' ? `data:${media.mimeType};base64,${encodeBase64(bytes)}` : undefined,
            audioDataUri: media.mediaKind === 'voice' ? `data:${media.mimeType};base64,${encodeBase64(bytes)}` : undefined }
        } catch {
          return { ...message, plainText: message.fileName || 'Encrypted attachment unavailable', decryptionFailed: true }
        }
      }
      const cipher = mine ? message.senderCiphertext : message.ciphertext
      const nonce = mine ? message.senderNonce : message.nonce
      const plainText = cipher && nonce ? (mine ? decryptMessage(cipher, nonce, pair.publicKey, pair.secretKey) : decryptMessage(cipher, nonce, theirPublicKey, pair.secretKey)) : null
      const gifCandidate = plainText?.startsWith('GIF|') ? plainText.slice(4) : null
      const gifUrl = gifCandidate && /^https:\/\/media\.tenor\.com\//i.test(gifCandidate) ? gifCandidate : undefined
      return { ...message, plainText: gifUrl ? 'GIF' : plainText || 'Unable to decrypt this message on this device.', gifUrl, decryptionFailed: !plainText }
    }))
    setMessages(hydrated)
  }, [userId, myId])

  useEffect(() => {
    authStorage.getUser<{ id?: string; _id?: string }>().then(parsed => {
      if (parsed) setMyId(parsed.id || parsed._id || null)
    })
  }, [])

  useEffect(() => { if (myId) loadThread().catch(() => Alert.alert('Error', 'Could not load this conversation.')).finally(() => setLoading(false)) }, [loadThread, myId])

  async function handleBlock() {
    if (!userId || blockLoading) return
    const token = await getToken(); if (!token) return
    setActionsOpen(false)
    const action = blocked ? 'unblock' : 'block'
    Alert.alert(
      blocked ? 'Unblock user?' : 'Block user?',
      blocked ? 'You will be able to send messages to this user again.' : 'You will not be able to send messages to this user while they are blocked.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: blocked ? 'Unblock' : 'Block',
          style: blocked ? 'default' : 'destructive',
          onPress: async () => {
            setBlockLoading(true)
            try {
              if (action === 'block') {
                await api.post(`/messages/${userId}/block`, {}, { headers: { Authorization: `Bearer ${token}` } })
                setBlocked(true)
                Alert.alert('User blocked', 'Messages from this user will remain blocked until you unblock them.')
              } else {
                await api.delete(`/messages/${userId}/block`, { headers: { Authorization: `Bearer ${token}` } })
                setBlocked(false)
                Alert.alert('User unblocked', 'You can message this user again.')
              }
            } catch (err: any) {
              Alert.alert(action === 'block' ? 'Could not block' : 'Could not unblock', err?.response?.data?.error || 'Something went wrong.')
            } finally {
              setBlockLoading(false)
            }
          }
        }
      ]
    )
  }

  function openReport(message: DisplayMessage) {
    setActionsOpen(false)
    setReportMessage(message)
    setReportContent(message.plainText)
    setReportReason('Harassment or abuse')
    setReportOpen(true)
  }

  async function submitReport() {
    if (!reportMessage || !userId || !reportContent.trim() || reporting) return
    const token = await getToken(); if (!token) return
    setReporting(true)
    try {
      await api.post(`/messages/${reportMessage._id}/report`, {
        disclosedContent: reportContent.trim(),
        reason: reportReason.trim()
      }, { headers: { Authorization: `Bearer ${token}` } })
      setReportOpen(false)
      setReportMessage(null)
      setReportContent('')
      Alert.alert('Report submitted', 'The message has been submitted for review.')
    } catch (err: any) {
      Alert.alert('Could not report', err?.response?.data?.error || 'Something went wrong.')
    } finally {
      setReporting(false)
    }
  }

  async function handleSend(valueOverride?: string) {
    const value = (valueOverride ?? text).trim(); if (!value || !userId || sending) return
    const token = await getToken(); if (!token) return
    setSending(true)
    try {
      const pair = await getOrCreateKeyPair(myId!, token)
      await ensureKeysRegistered(token, myId!)
      const theirPublicKey = await getTheirPublicKey(userId, token)
      if (!theirPublicKey) throw new Error('This user has not enabled secure messaging yet.')
      const encrypted = encryptForBoth(value, theirPublicKey, pair.publicKey, pair.secretKey)
      await api.post('/messages', { receiverId: userId, ...encrypted }, { headers: { Authorization: `Bearer ${token}` } })
      if (valueOverride === undefined) setText('')
      setStickersOpen(false)
      await loadThread()
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100)
    } catch (err: any) { Alert.alert('Could not send', err?.response?.data?.error || err?.message || 'Something went wrong.') } finally { setSending(false) }
  }



  async function searchGifs() {
    const query = gifQuery.trim()
    if (query.length < 2 || gifLoading) return
    const token = await getToken()
    if (!token) return
    setGifLoading(true)
    try {
      const response = await api.get('/messages/gifs/search', { params: { q: query }, headers: { Authorization: `Bearer ${token}` } })
      setGifResults(response.data.data || [])
    } catch (error: any) {
      setGifResults([])
      Alert.alert('GIF search unavailable', error?.response?.data?.error || 'Please try again later.')
    } finally {
      setGifLoading(false)
    }
  }

  function sendGif(url: string) {
    if (!/^https:\/\/media\.tenor\.com\//i.test(url)) return
    setGifOpen(false)
    setGifQuery('')
    setGifResults([])
    void handleSend(`GIF|${url}`)
  }

  async function uploadMedia(bytes: Uint8Array, fileName: string, mimeType: string, mediaKind: 'image' | 'file' | 'voice', durationMs?: number) {
    if (!userId || sending || mediaSending) return
    if (!bytes.length || bytes.length > 3 * 1024 * 1024) {
      Alert.alert('File too large', 'Choose a file smaller than 3 MB.')
      return
    }
    const token = await getToken()
    if (!token) return
    setMediaSending(true)
    try {
      const pair = await getOrCreateKeyPair(myId!, token)
      await ensureKeysRegistered(token, myId!)
      const theirPublicKey = await getTheirPublicKey(userId, token)
      if (!theirPublicKey) throw new Error('The recipient has not enabled secure messaging.')
      const encrypted = encryptBytesForBoth(bytes, theirPublicKey, pair.publicKey, pair.secretKey)
      await api.post(`/messages/attachments/${userId}`, {
        ...encrypted,
        fileName: fileName.slice(0, 160),
        mimeType,
        fileSize: bytes.length,
        mediaKind,
        ...(mediaKind === 'voice' ? { durationMs } : {})
      }, { headers: { Authorization: `Bearer ${token}` } })
      await loadThread()
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100)
    } catch (err: any) {
      Alert.alert('Upload failed', err?.response?.data?.error || err?.message || 'Could not send encrypted attachment.')
    } finally {
      setMediaSending(false)
    }
  }


  async function openFileAttachment(message: DisplayMessage) {
    if (!message.attachmentId || Platform.OS === 'web') {
      Alert.alert('Open attachment', 'File preview is currently available in the mobile app.')
      return
    }
    const token = await getToken()
    if (!token) return
    try {
      const response = await api.get(`/messages/attachments/${message.attachmentId}`, { headers: { Authorization: `Bearer ${token}` } })
      const media = response.data.data
      const mine = message.senderId.toString() === myId
      const pair = await getOrCreateKeyPair(myId!, token)
      const peerKey = await getTheirPublicKey(userId, token)
      if (!peerKey) throw new Error('The sender key is unavailable.')
      const bytes = decryptBytes(media.ciphertext, media.nonce, mine ? pair.publicKey : peerKey, pair.secretKey)
      if (!bytes) throw new Error('The file could not be decrypted on this device.')
      const safeName = String(media.fileName || 'attachment').replace(/[^A-Za-z0-9._ -]/g, '_')
      const file = new File(Paths.cache, `${getTimestamp()}-${safeName}`)
      await file.write(bytes)
      await file.preview({ title: safeName, mimeType: media.mimeType })
    } catch (error: any) {
      Alert.alert('Could not open attachment', error?.response?.data?.error || error?.message || 'Please try again.')
    }
  }

  async function handleVoiceNote() {
    if (mediaSending || sending) return
    if (!recorderState.isRecording) {
      try {
        const permission = await AudioModule.requestRecordingPermissionsAsync()
        if (!permission.granted) {
          Alert.alert('Microphone permission needed', 'Allow microphone access to record a voice note.')
          return
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
        await recorder.prepareToRecordAsync()
        recorder.record()
        recordingStartedAt.current = getTimestamp()
      } catch (error: any) {
        Alert.alert('Recording unavailable', error?.message || 'Could not start recording.')
      }
      return
    }
    try {
      await recorder.stop()
      const durationMs = getTimestamp() - (recordingStartedAt.current || getTimestamp())
      recordingStartedAt.current = null
      const uri = recorder.uri
      if (!uri) throw new Error('The voice note could not be saved.')
      if (durationMs > 5 * 60 * 1000) throw new Error('Voice notes are limited to five minutes.')
      const response = await fetch(uri)
      const bytes = new Uint8Array(await response.arrayBuffer())
      const mimeType = Platform.OS === 'android' ? 'audio/3gpp' : Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4'
      await uploadMedia(bytes, 'voice-note', mimeType, 'voice', durationMs)
    } catch (error: any) {
      Alert.alert('Voice note failed', error?.response?.data?.error || error?.message || 'Could not send the recording.')
    }
  }

  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo-library access to attach an image.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, base64: true })
    if (result.canceled || !result.assets[0]) return
    const asset = result.assets[0]
    const base64 = asset.base64
    if (!base64) return
    await uploadMedia(decodeBase64(base64), asset.fileName || `photo-${getTimestamp()}.jpg`, asset.mimeType || 'image/jpeg', 'image')
  }

  async function pickFile() {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false })
    if (result.canceled || !result.assets[0]) return
    const asset = result.assets[0]
    if (asset.size && asset.size > 3 * 1024 * 1024) {
      Alert.alert('File too large', 'Choose a file smaller than 3 MB.')
      return
    }
    const response = await fetch(asset.uri)
    const bytes = new Uint8Array(await response.arrayBuffer())
    await uploadMedia(bytes, asset.name, asset.mimeType || 'application/octet-stream', 'file')
  }

  function openAttachmentMenu() {
    Alert.alert('Attach to message', 'Files are encrypted on this device before they are sent.', [
      { text: 'Photo', onPress: () => { void pickImage() } },
      { text: 'Document', onPress: () => { void pickFile() } },
      { text: 'Cancel', style: 'cancel' }
    ])
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={80}>
      <Stack.Screen options={{ title: name || 'Conversation', headerRight: () => (
        <TouchableOpacity onPress={() => setActionsOpen(true)} accessibilityRole="button" accessibilityLabel="Conversation actions" accessibilityHint="Open block and report options" style={{ paddingHorizontal: 8 }}>
          <Ionicons name="ellipsis-vertical" size={21} color={colors.text} />
        </TouchableOpacity>
      ) }} />
      <View style={styles.securityBar} accessibilityRole="text" accessibilityLiveRegion="polite" accessibilityLabel={secureReady ? "End-to-end encrypted messaging is active" : "Secure messaging is unavailable"}><Ionicons name={secureReady ? 'lock-closed' : 'lock-open-outline'} size={14} color={secureReady ? colors.primary : '#a66b00'} /><Text style={[styles.securityText, !secureReady && styles.securityWarning]}>{secureReady ? 'End-to-end encrypted' : 'Secure messaging unavailable'}</Text></View>
      <FlatList ref={listRef} data={messages} accessibilityLabel="Conversation messages" keyExtractor={m => m._id} contentContainerStyle={styles.list} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); try { await loadThread() } finally { setRefreshing(false) } }} colors={[colors.primary]} />} onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })} ListEmptyComponent={<Text style={styles.emptyText}>{secureReady ? 'No messages yet. Say hello.' : 'The recipient needs to enable secure messaging before you can chat.'}</Text>} renderItem={({ item }) => { const mine = item.senderId.toString() === myId; const time = new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); return <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]} accessible accessibilityRole="text" accessibilityLabel={(mine ? "You" : (name || "Contact")) + " sent: " + item.plainText + ". " + time}>{item.gifUrl ? <Image source={{ uri: item.gifUrl }} style={styles.attachmentImage} resizeMode="cover" /> : item.imageDataUri ? <Image source={{ uri: item.imageDataUri }} style={styles.attachmentImage} resizeMode="cover" /> : item.audioDataUri ? <VoiceNotePlayer uri={item.audioDataUri} colors={colors} /> : item.kind === 'attachment' ? <TouchableOpacity onPress={() => void openFileAttachment(item)} style={styles.attachmentRow} accessibilityRole="button" accessibilityLabel={`Open encrypted file ${item.plainText}`}><Ionicons name="document-outline" size={22} color={mine ? '#fff' : colors.primary} /><View style={styles.attachmentText}><Text style={[styles.bubbleText, mine && styles.bubbleTextMine]} numberOfLines={2}>{item.plainText}</Text><Text style={[styles.attachmentMeta, mine && styles.timeMine]}>{item.fileSize ? `${(item.fileSize / 1024 / 1024).toFixed(2)} MB · Tap to open` : 'Encrypted attachment'}</Text></View></TouchableOpacity> : <Text style={[styles.bubbleText, mine && styles.bubbleTextMine, item.decryptionFailed && styles.decryptWarning]}>{item.plainText}</Text>}<View style={styles.bubbleFooter}><Text style={[styles.time, mine && styles.timeMine]}>{time}</Text>{!mine && <TouchableOpacity onPress={() => openReport(item)} accessibilityRole="button" accessibilityLabel="Report this message"><Ionicons name="flag-outline" size={14} color={colors.textMuted} /></TouchableOpacity>}</View></View> }} />
      {stickersOpen && <View style={styles.stickerTray}>{['👍','❤️','😂','🎉','🔥','👏','🙏','💯','😍','🤝','🥳','💡'].map(sticker => <TouchableOpacity key={sticker} onPress={() => handleSend(sticker)} style={styles.stickerChoice}><Text style={styles.stickerEmoji}>{sticker}</Text></TouchableOpacity>)}</View>}<View style={styles.inputRow}><TouchableOpacity onPress={openAttachmentMenu} disabled={!secureReady || mediaSending} style={styles.attachButton} accessibilityRole="button" accessibilityLabel="Attach photo or document"><Ionicons name="add" size={24} color={secureReady ? colors.primary : colors.textMuted} /></TouchableOpacity><TouchableOpacity onPress={() => setStickersOpen(value => !value)} disabled={!secureReady} style={styles.attachButton} accessibilityRole="button" accessibilityLabel="Open stickers"><Ionicons name="happy-outline" size={21} color={secureReady ? colors.primary : colors.textMuted} /></TouchableOpacity><TouchableOpacity onPress={() => setGifOpen(true)} disabled={!secureReady} style={styles.gifButton} accessibilityRole="button" accessibilityLabel="Search GIFs"><Text style={styles.gifButtonText}>GIF</Text></TouchableOpacity><TextInput style={styles.input} placeholder={secureReady ? 'Message…' : 'Secure messaging unavailable'} placeholderTextColor="#888" value={text} onChangeText={setText} multiline editable={secureReady && !sending} maxLength={2000} accessibilityLabel="Message" accessibilityHint="Type your message. It will be end-to-end encrypted before sending." returnKeyType="default" /><TouchableOpacity onPress={handleVoiceNote} disabled={!secureReady || sending || mediaSending} style={styles.attachButton} accessibilityRole="button" accessibilityLabel={recorderState.isRecording ? 'Stop and send voice note' : 'Record voice note'}><Ionicons name={recorderState.isRecording ? 'stop-circle' : 'mic-outline'} size={22} color={recorderState.isRecording ? '#c0392b' : colors.primary} /></TouchableOpacity><TouchableOpacity onPress={() => { void handleSend() }} disabled={!secureReady || sending || mediaSending || !text.trim()} style={[styles.sendButton, (!secureReady || !text.trim()) && styles.sendDisabled]} accessibilityRole="button" accessibilityLabel="Send encrypted message" accessibilityHint="Sends the typed message securely" accessibilityState={{ disabled: !secureReady || sending || !text.trim() }}>{sending || mediaSending ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="send" size={18} color="#fff" />}</TouchableOpacity></View>
      <Modal visible={actionsOpen} transparent animationType="fade" onRequestClose={() => setActionsOpen(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setActionsOpen(false)}>
          <View style={styles.actionCard}>
            <Text style={styles.modalTitle}>Conversation actions</Text>
            <TouchableOpacity style={styles.actionRow} onPress={handleBlock} disabled={blockLoading} accessibilityRole="button" accessibilityLabel={blocked ? 'Unblock user' : 'Block user'}>
              <Ionicons name="ban-outline" size={20} color={colors.danger} />
              <Text style={blocked ? styles.actionText : styles.dangerAction}>{blockLoading ? 'Please wait…' : (blocked ? 'Unblock user' : 'Block user')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionRow} onPress={() => setActionsOpen(false)} accessibilityRole="button" accessibilityLabel="Cancel">
              <Ionicons name="close-outline" size={20} color={colors.text} />
              <Text style={styles.actionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={gifOpen} animationType="slide" transparent onRequestClose={() => setGifOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.gifModal}>
            <View style={styles.gifHeader}>
              <Text style={styles.modalTitle}>Search GIFs</Text>
              <TouchableOpacity onPress={() => setGifOpen(false)} accessibilityRole="button" accessibilityLabel="Close GIF search"><Ionicons name="close" size={22} color={colors.text} /></TouchableOpacity>
            </View>
            <View style={styles.gifSearchRow}>
              <TextInput value={gifQuery} onChangeText={setGifQuery} placeholder="Search reactions…" placeholderTextColor={colors.textMuted} style={styles.gifSearchInput} maxLength={80} returnKeyType="search" onSubmitEditing={searchGifs} />
              <TouchableOpacity onPress={searchGifs} disabled={gifLoading || gifQuery.trim().length < 2} style={styles.gifSearchButton}>{gifLoading ? <ActivityIndicator color="#fff" /> : <Ionicons name="search" size={18} color="#fff" />}</TouchableOpacity>
            </View>
            <FlatList data={gifResults} numColumns={2} keyExtractor={item => item.id} contentContainerStyle={styles.gifGrid} ListEmptyComponent={<Text style={styles.gifEmpty}>{gifLoading ? 'Searching…' : 'Search for a GIF to share.'}</Text>} renderItem={({ item }) => <TouchableOpacity style={styles.gifTile} onPress={() => sendGif(item.url)} accessibilityRole="button" accessibilityLabel={`Send GIF: ${item.title}`}><Image source={{ uri: item.previewUrl }} style={styles.gifPreview} resizeMode="cover" /><Text style={styles.gifTitle} numberOfLines={1}>{item.title}</Text></TouchableOpacity>} />
            <Text style={styles.gifAttribution}>GIFs provided by Tenor. Search uses safe content filtering.</Text>
          </View>
        </View>
      </Modal>
      <Modal visible={reportOpen} transparent animationType="slide" onRequestClose={() => { if (!reporting) setReportOpen(false) }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.reportCard}>
            <Text style={styles.modalTitle}>Report message</Text>
            <Text style={styles.modalHint}>Because messages are end-to-end encrypted, you choose what content to disclose for review.</Text>
            <Text style={styles.fieldLabel}>Reason</Text>
            <TextInput style={styles.inputField} value={reportReason} onChangeText={setReportReason} maxLength={120} accessibilityLabel="Report reason" />
            <Text style={styles.fieldLabel}>Message content</Text>
            <TextInput style={[styles.inputField, styles.reportContent]} value={reportContent} onChangeText={setReportContent} multiline maxLength={2000} accessibilityLabel="Reported message content" />
            <View style={styles.reportButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setReportOpen(false)} disabled={reporting}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.reportButton} onPress={submitReport} disabled={reporting || !reportContent.trim() || !reportReason.trim()} accessibilityRole="button" accessibilityLabel="Submit message report">
                {reporting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.reportButtonText}>Submit report</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  )
}


function VoiceNotePlayer({ uri, colors }: { uri: string; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  const player = useAudioPlayer(uri)
  const status = useAudioPlayerStatus(player)
  return (
    <TouchableOpacity onPress={() => status.playing ? player.pause() : player.play()} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 150, paddingVertical: 6 }} accessibilityRole="button" accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'}>
      <Ionicons name={status.playing ? 'pause-circle' : 'play-circle'} size={30} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>Voice note</Text>
        <Text style={{ color: colors.textMuted, fontSize: 10 }}>{status.duration > 0 ? `${Math.floor(status.duration)} sec` : 'Tap to play'}</Text>
      </View>
    </TouchableOpacity>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, decryptWarning: { fontStyle: 'italic', color: colors.warning }, securityWarning: { color: colors.warning }, centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  securityBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 7, backgroundColor: colors.successSoft, borderBottomWidth: 1, borderBottomColor: colors.border }, securityText: { fontSize: 11, color: colors.primary, fontWeight: '700' },
  list: { padding: 16, paddingBottom: 8 }, emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: 40, paddingHorizontal: 25, lineHeight: 20 },
  bubble: { maxWidth: '78%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9, marginBottom: 8 }, bubbleMine: { backgroundColor: colors.primary, alignSelf: 'flex-end', borderBottomRightRadius: 4 }, bubbleTheirs: { backgroundColor: colors.surface, alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border }, bubbleText: { fontSize: 14, color: colors.text }, bubbleTextMine: { color: '#fff' }, time: { fontSize: 9, color: colors.textMuted, marginTop: 4, alignSelf: 'flex-end' }, timeMine: { color: colors.primarySoft },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 }, actionCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20 }, modalTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 14 }, actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }, dangerAction: { color: '#b42318', fontSize: 15, fontWeight: '700' }, actionText: { color: colors.text, fontSize: 15 }, reportCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20 }, modalHint: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginBottom: 14 }, fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted, marginBottom: 5 }, inputField: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 }, reportContent: { minHeight: 90, textAlignVertical: 'top' }, reportButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 }, cancelButton: { paddingHorizontal: 16, paddingVertical: 11 }, cancelText: { color: colors.textMuted, fontWeight: '700' }, reportButton: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11, minWidth: 110, alignItems: 'center' }, reportButtonText: { color: '#fff', fontWeight: '800' }, bubbleFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }, inputRow: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }, input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, maxHeight: 100 }, attachButton: { width: 38, height: 40, alignItems: 'center', justifyContent: 'center' }, attachmentImage: { width: 210, height: 180, borderRadius: 10 }, stickerTray: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 10, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }, stickerChoice: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.surfaceAlt }, stickerEmoji: { fontSize: 24 }, gifButton: { minWidth: 38, height: 40, alignItems: 'center', justifyContent: 'center' }, gifButtonText: { color: colors.primary, fontSize: 12, fontWeight: '900' }, gifModal: { backgroundColor: colors.surface, borderRadius: 16, padding: 15, maxHeight: '85%' }, gifHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, gifSearchRow: { flexDirection: 'row', gap: 8, marginBottom: 10 }, gifSearchInput: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: colors.text }, gifSearchButton: { width: 42, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, gifGrid: { paddingBottom: 8 }, gifTile: { flex: 1, margin: 4, backgroundColor: colors.surfaceAlt, borderRadius: 10, overflow: 'hidden' }, gifPreview: { width: '100%', height: 105 }, gifTitle: { color: colors.textMuted, fontSize: 10, padding: 5 }, gifEmpty: { color: colors.textMuted, textAlign: 'center', padding: 28 }, gifAttribution: { color: colors.textMuted, fontSize: 9, textAlign: 'center', paddingTop: 8 }, attachmentRow: { flexDirection: 'row', alignItems: 'center', gap: 9, minWidth: 150 }, attachmentText: { flex: 1 }, attachmentMeta: { fontSize: 10, color: colors.textMuted, marginTop: 3 }, sendButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, sendDisabled: { backgroundColor: colors.surfaceAlt }
  })
}
