import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, useWindowDimensions } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useAppTheme } from '../context/ThemeContext'

export default function LandingScreen() {
  const router = useRouter()
  const { colors } = useAppTheme()
  const { width, height } = useWindowDimensions()
  const styles = createStyles(colors)
  const compact = width < 420
  const logoSize = Math.min(112, Math.max(76, width * 0.22))
  const photoHeight = Math.min(260, Math.max(160, height * 0.3))

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.page, { minHeight: height }]}>
          <View style={[styles.hero, { paddingTop: compact ? 28 : 40 }]}>
            <View style={[styles.blob, styles.blobTopLeft]} />
            <View style={[styles.blob, styles.blobTopRight]} />
            <Image
              source={require('../assets/images/logo.png')}
              style={{ width: logoSize, height: logoSize, marginBottom: compact ? 12 : 16, borderRadius: 12 }}
              resizeMode="contain"
              accessibilityLabel="Federal University of Applied Sciences, Kachia logo"
            />
            <View style={styles.wordmarkRow}>
              <Text style={[styles.wordmarkDark, compact && styles.wordmarkCompact]}>FUASK</Text>
              <View style={styles.wordmarkLightRow}>
                <Text style={[styles.wordmarkLight, compact && styles.wordmarkCompact]}>Connect</Text>
                <View style={styles.chatBubble}><Ionicons name="chatbubble-ellipses" size={12} color="#fff" /></View>
              </View>
            </View>
            <View style={styles.divider} />
            <Text style={styles.tagline}>One University. One App. One Community.</Text>
            <Text style={styles.subtitle}>Stay updated, stay connected and stay ahead with everything FUASK.</Text>
          </View>

          <View style={[styles.photoWrap, { height: photoHeight }]}>
            <Image source={require('../assets/images/campus.jpg')} style={styles.photo} resizeMode="cover" accessibilityLabel="FUASK campus" />
            <LinearGradient colors={['transparent', colors.background]} style={styles.photoFade} />
          </View>

          <View style={styles.bottomSection}>
            <TouchableOpacity accessibilityRole="button" style={styles.getStartedButton} onPress={() => router.push('/get-started')} activeOpacity={0.88}>
              <Text style={styles.getStartedText}>Get Started</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="link" onPress={() => router.push('/register')} style={styles.createRow}>
              <Text style={styles.createText}>New here? <Text style={styles.createLink}>Create an account</Text></Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, width: '100%', alignSelf: 'stretch', backgroundColor: colors.background, overflow: 'hidden' },
    scroll: { flex: 1, width: '100%' },
    scrollContent: { flexGrow: 1, width: '100%', alignItems: 'center' },
    page: { width: '100%', maxWidth: 860, alignSelf: 'center', overflow: 'hidden', justifyContent: 'space-between' },
    hero: { width: '100%', alignItems: 'center', paddingHorizontal: 24, paddingBottom: 22, overflow: 'hidden' },
    blob: { position: 'absolute', borderRadius: 300, backgroundColor: colors.primarySoft, opacity: 0.48 },
    blobTopLeft: { width: 190, height: 190, top: -104, left: -92 },
    blobTopRight: { width: 160, height: 160, top: -94, right: -82 },
    wordmarkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 5 },
    wordmarkDark: { fontSize: 34, fontWeight: '800', color: colors.text, letterSpacing: -1 },
    wordmarkLightRow: { flexDirection: 'row', alignItems: 'flex-start' },
    wordmarkLight: { fontSize: 34, fontWeight: '800', color: colors.primary, letterSpacing: -1 },
    wordmarkCompact: { fontSize: 29 },
    chatBubble: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 2, marginTop: 1 },
    divider: { width: 38, height: 3, backgroundColor: colors.primary, borderRadius: 2, marginVertical: 13 },
    tagline: { fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 6 },
    subtitle: { maxWidth: 430, fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
    photoWrap: { width: '100%', position: 'relative', overflow: 'hidden' },
    photo: { width: '100%', height: '100%' },
    photoFade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 58 },
    bottomSection: { width: '100%', alignItems: 'center', paddingHorizontal: 24, paddingTop: 8, paddingBottom: 30 },
    getStartedButton: { width: '100%', maxWidth: 520, minHeight: 54, flexDirection: 'row', backgroundColor: colors.primary, borderRadius: 13, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', gap: 9 },
    getStartedText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    createRow: { alignItems: 'center', marginTop: 16, padding: 4 },
    createText: { fontSize: 13, color: colors.textMuted },
    createLink: { color: colors.primary, fontWeight: '700' },
  })
}
