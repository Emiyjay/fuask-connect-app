import { useEffect, useRef, useState } from 'react'
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useAppTheme } from '../context/ThemeContext'

const STORAGE_KEY = 'fuask-connect-install-prompt-seen'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export default function PWAInstallPrompt() {
  const { colors, isDark } = useAppTheme()
  const [visible, setVisible] = useState(false)
  const [iosInstructions, setIosInstructions] = useState(false)
  const installEvent = useRef<InstallPromptEvent | null>(null)

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return

    let active = true
    let alreadySeen = false

    try {
      alreadySeen = window.localStorage.getItem(STORAGE_KEY) === '1'
    } catch {
      // Storage may be unavailable in private browsing.
    }
    if (alreadySeen) return

    const markSeen = () => {
      try {
        window.localStorage.setItem(STORAGE_KEY, '1')
      } catch {
        // The prompt remains usable for this visit if storage is unavailable.
      }
    }

    const handleInstallAvailable = (event: Event) => {
      event.preventDefault()
      installEvent.current = event as InstallPromptEvent
      if (active) setVisible(true)
    }

    const handleInstalled = () => {
      markSeen()
      if (active) setVisible(false)
      installEvent.current = null
    }

    window.addEventListener('beforeinstallprompt', handleInstallAvailable)
    window.addEventListener('appinstalled', handleInstalled)

    // Safari on iPhone/iPad does not expose beforeinstallprompt.
    const userAgent = window.navigator.userAgent
    const isAppleMobile = /iPad|iPhone|iPod/.test(userAgent) ||
      (userAgent.includes('Mac') && 'ontouchend' in document)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true

    if (isAppleMobile && !isStandalone) {
      setIosInstructions(true)
      setVisible(true)
    }

    return () => {
      active = false
      window.removeEventListener('beforeinstallprompt', handleInstallAvailable)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const dismiss = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // Ignore storage restrictions.
    }
    setVisible(false)
  }

  const install = async () => {
    const event = installEvent.current
    if (!event) return
    await event.prompt()
    const choice = await event.userChoice
    if (choice.outcome === 'accepted') {
      try {
        window.localStorage.setItem(STORAGE_KEY, '1')
      } catch {
        // Installation still proceeds if storage is unavailable.
      }
      setVisible(false)
    } else {
      dismiss()
    }
    installEvent.current = null
  }

  if (Platform.OS !== 'web') return null

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.appIcon, { color: colors.primary }]}>F</Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>
            Install FUASK Connect
          </Text>
          <Text style={[styles.description, { color: colors.textMuted }]}>
            {iosInstructions
              ? 'Add FUASK Connect to your Home Screen for quicker access and an app-like experience.'
              : 'Get faster access to your campus community. Add FUASK Connect to your device and open it like a regular app.'}
          </Text>

          {iosInstructions && (
            <View style={[styles.steps, { backgroundColor: colors.surfaceAlt }]}>
              <Text style={[styles.stepText, { color: colors.text }]}>
                1. Tap the Share button in Safari.
              </Text>
              <Text style={[styles.stepText, { color: colors.text }]}>
                2. Choose “Add to Home Screen”.
              </Text>
              <Text style={[styles.stepText, { color: colors.text }]}>
                3. Tap “Add” to finish.
              </Text>
            </View>
          )}

          {!iosInstructions && (
            <Pressable
              accessibilityRole="button"
              onPress={() => void install()}
              style={[styles.installButton, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.installButtonText}>Install app</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={dismiss}
            style={styles.laterButton}
          >
            <Text style={[styles.laterText, { color: colors.textMuted }]}>
              Not now
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  appIcon: {
    fontSize: 30,
    fontWeight: '800',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 9,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 20,
  },
  steps: {
    width: '100%',
    borderRadius: 12,
    padding: 14,
    gap: 9,
    marginBottom: 18,
  },
  stepText: {
    fontSize: 13,
    lineHeight: 19,
  },
  installButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  installButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  laterButton: {
    paddingVertical: 13,
    paddingHorizontal: 20,
    marginTop: 4,
  },
  laterText: {
    fontSize: 14,
    fontWeight: '600',
  },
})
