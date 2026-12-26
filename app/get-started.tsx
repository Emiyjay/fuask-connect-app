import { useAppTheme } from '../context/ThemeContext'
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, ScrollView } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

const FEATURES = [
  { key: 'verified', icon: 'shield-checkmark-outline', label: 'Verified Identity' },
  { key: 'realtime', icon: 'notifications-outline', label: 'Real-time Updates' },
  { key: 'community', icon: 'people-outline', label: 'Your Community' },
] as const

export default function GetStartedScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  const router = useRouter()

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.panel}>
          <Image source={require('../assets/images/logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="FUASK logo" />
          <Text style={styles.title}>FUASK Connect</Text>
          <Text style={styles.tagline}>Your Campus. Verified. Connected.</Text>

          <View style={styles.featureRow}>
            {FEATURES.map(feature => (
              <View key={feature.key} style={styles.featureItem}>
                <View style={styles.featureIconCircle}>
                  <Ionicons name={feature.icon as any} size={22} color={colors.primary} />
                </View>
                <Text style={styles.featureLabel}>{feature.label}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity accessibilityRole="button" style={styles.primaryButton} onPress={() => router.push('/register')}>
            <Text style={styles.primaryButtonText}>Register as Student</Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            style={styles.outlineButton}
            onPress={() => Alert.alert('Staff Registration', 'Staff account onboarding is not yet available. Please contact the University administrator.')}
          >
            <Text style={styles.outlineButtonText}>Register as Staff</Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="link" onPress={() => router.push('/login')} style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? <Text style={styles.loginLink}>Log In</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, width: '100%', backgroundColor: colors.surface },
    scroll: { flex: 1, width: '100%' },
    content: { flexGrow: 1, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 32 },
    panel: { width: '100%', maxWidth: 480, alignItems: 'center', alignSelf: 'center' },
    logo: { width: 84, height: 84, marginBottom: 14 },
    title: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 4, textAlign: 'center' },
    tagline: { fontSize: 14, color: colors.textMuted, marginBottom: 32, textAlign: 'center' },
    featureRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: '100%', maxWidth: 440, marginBottom: 36, rowGap: 18 },
    featureItem: { alignItems: 'center', flexGrow: 1, flexBasis: 110, maxWidth: 140, paddingHorizontal: 4 },
    featureIconCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
    featureLabel: { fontSize: 11, color: colors.text, textAlign: 'center', fontWeight: '600' },
    primaryButton: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 16, width: '100%', maxWidth: 420, alignItems: 'center', marginBottom: 12 },
    primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    outlineButton: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 8, paddingVertical: 16, width: '100%', maxWidth: 420, alignItems: 'center' },
    outlineButtonText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
    loginRow: { marginTop: 24, padding: 6 },
    loginText: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
    loginLink: { color: colors.primary, fontWeight: '700' },
  })
}
