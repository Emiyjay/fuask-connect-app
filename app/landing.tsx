import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useAppTheme } from '../context/ThemeContext'

const DARK_GREEN = '#1a4d2e'
const GREEN = '#1a7a3c'

export default function LandingScreen() {
  const router = useRouter()
  const { colors } = useAppTheme()
  const styles = createStyles(colors)

  return (
    <View style={styles.container}>
      <View style={[styles.blob, styles.blobTopLeft]} />
      <View style={[styles.blob, styles.blobTopRight]} />

      <View style={styles.content}>
        <Image source={require('../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />

        <View style={styles.wordmarkRow}>
          <Text style={styles.wordmarkDark}>Fuask</Text>
          <View style={styles.wordmarkLightRow}>
            <Text style={styles.wordmarkLight}>Connect</Text>
            <View style={styles.chatBubble}>
              <Ionicons name="chatbubble-ellipses" size={14} color="#fff" />
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <Text style={styles.tagline}>One University. One App. One Community.</Text>
        <Text style={styles.subtitle}>Stay updated, stay connected and stay ahead with everything FUASK.</Text>
      </View>

      <View style={styles.photoWrap}>
        {/* Replace with a real photo of the FUASK campus at assets/images/campus.jpg */}
        <Image source={require('../assets/images/campus.jpg')} style={styles.photo} resizeMode="cover" />
        <LinearGradient 
	 colors={['transparent', colors.background]}
          style={styles.photoFade}
        />
      </View>

      <View style={styles.bottomSection}>
        <TouchableOpacity style={styles.getStartedButton} onPress={() => router.push('/get-started')}>
          <Text style={styles.getStartedText}>Get Started</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/register')} style={styles.createRow}>
          <Text style={styles.createText}>
            New here? <Text style={styles.createLink}>Create an account</Text>
          </Text>
        </TouchableOpacity>
      </View>

    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  blob: { position: 'absolute', borderRadius: 300, backgroundColor: colors.primarySoft },
  blobTopLeft: { width: 220, height: 220, top: -80, left: -80 },
  blobTopRight: { width: 180, height: 180, top: -60, right: -90 },
  content: { alignItems: 'center', paddingTop: 62, paddingHorizontal: 24 },
  logo: { width: 124, height: 124, marginBottom: 16 },
  wordmarkRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wordmarkDark: { fontSize: 34, fontWeight: '800', color: colors.text },
  wordmarkLightRow: { flexDirection: 'row', alignItems: 'flex-start' },
  wordmarkLight: { fontSize: 34, fontWeight: '800', color: colors.primary },
  chatBubble: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 2, marginTop: 2 },
  divider: { width: 36, height: 3, backgroundColor: colors.primary, borderRadius: 2, marginVertical: 14 },
  tagline: { fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19, paddingHorizontal: 10 },
  photoWrap: { height: 220, marginTop: 24 },
  photo: { width: '100%', height: '100%' },
  photoFade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80 },
  bottomSection: { paddingHorizontal: 24, paddingTop: 10 },
  getStartedButton: { flexDirection: 'row', backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', gap: 8 },
  getStartedText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  createRow: { alignItems: 'center', marginTop: 16 },
  createText: { fontSize: 13, color: colors.textMuted },
  createLink: { color: colors.primary, fontWeight: '700' }
  })
}
