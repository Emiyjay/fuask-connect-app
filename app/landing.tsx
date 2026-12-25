import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useAppTheme } from '../context/ThemeContext'

export default function LandingScreen() {
  const router = useRouter()
  const { colors } = useAppTheme()
  const styles = createStyles(colors)

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.page}>
          <View style={styles.hero}>
            <View style={[styles.blob, styles.blobTopLeft]} />
            <View style={[styles.blob, styles.blobTopRight]} />
            <Image source={require('../assets/images/logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Federal University of Applied Sciences, Kachia logo" />
            <View style={styles.wordmarkRow}>
              <Text style={styles.wordmarkDark}>FUASK</Text>
              <View style={styles.wordmarkLightRow}>
                <Text style={styles.wordmarkLight}>Connect</Text>
                <View style={styles.chatBubble}><Ionicons name="chatbubble-ellipses" size={12} color="#fff" /></View>
              </View>
            </View>
            <View style={styles.divider} />
            <Text style={styles.tagline}>One University. One App. One Community.</Text>
            <Text style={styles.subtitle}>Stay updated, stay connected and stay ahead with everything FUASK.</Text>
          </View>

          <View style={styles.photoWrap}>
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
    page: { width: '100%', maxWidth: 760, minHeight: '100%', alignSelf: 'center', overflow: 'hidden' },
    hero: { width: '100%', alignItems: 'center', paddingTop: 36, paddingHorizontal: 24, paddingBottom: 22, overflow: 'hidden' },
    blob: { position: 'absolute', borderRadius: 300, backgroundColor: colors.primarySoft, opacity: 0.48 },
    blobTopLeft: { width: 190, height: 190, top: -104, left: -92 },
    blobTopRight: { width: 160, height: 160, top: -94, right: -82 },
    logo: { width: 104, height: 104, marginBottom: 16, borderRadius: 12 },
    wordmarkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 5 },
    wordmarkDark: { fontSize: 32, fontWeight: '800', color: colors.text, letterSpacing: -1 },
    wordmarkLightRow: { flexDirection: 'row', alignItems: 'flex-start' },
    wordmarkLight: { fontSize: 32, fontWeight: '800', color: colors.primary, letterSpacing: -1 },
    chatBubble: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 2, marginTop: 1 },
    divider: { width: 38, height: 3, backgroundColor: colors.primary, borderRadius: 2, marginVertical: 13 },
    tagline: { fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 6 },
    subtitle: { maxWidth: 430, fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
    photoWrap: { width: '100%', height: 240, position: 'relative', overflow: 'hidden' },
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
