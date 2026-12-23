import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'

const GREEN = '#1a7a3c'
const INK = '#15251c'
const MUTED = '#66756c'

export default function LandingScreen() {
  const router = useRouter()

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.brandRow}>
          <Image source={require('../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
          <View>
            <Text style={styles.wordmark}>FUASK <Text style={styles.wordmarkAccent}>Connect</Text></Text>
            <Text style={styles.brandCaption}>YOUR CAMPUS, CONNECTED</Text>
          </View>
        </View>

        <View style={styles.messageBlock}>
          <Text style={styles.eyebrow}>THE UNIVERSITY COMMUNITY PLATFORM</Text>
          <Text style={styles.headline}>Everything happening on campus. <Text style={styles.headlineAccent}>In one place.</Text></Text>
          <Text style={styles.subtitle}>Stay informed, keep up with academic activities and connect with the people who make FUASK your community.</Text>
        </View>
      </View>

      <View style={styles.photoWrap}>
        <Image source={require('../assets/images/campus.jpg')} style={styles.photo} resizeMode="cover" />
        <LinearGradient colors={['transparent', 'rgba(14,35,24,0.34)']} style={styles.photoShade} />
        <View style={styles.photoCaption}>
          <Ionicons name="location-outline" size={14} color="#fff" />
          <Text style={styles.photoCaptionText}>Federal University of Applied Sciences, Kachia</Text>
        </View>
      </View>

      <View style={styles.bottomSection}>
        <TouchableOpacity style={styles.primaryButton} onPress={() => router.push('/get-started')} accessibilityRole="button">
          <Text style={styles.primaryButtonText}>Explore FUASK Connect</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/login')} style={styles.loginRow}>
          <Text style={styles.loginText}>Already a member? <Text style={styles.loginLink}>Sign in</Text></Text>
        </TouchableOpacity>
        <Text style={styles.footerNote}>A shared digital space for the FUASK community.</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fbfcfa' },
  content: { paddingTop: 58, paddingHorizontal: 25 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  logo: { width: 58, height: 58 },
  wordmark: { fontSize: 23, fontWeight: '800', color: INK, letterSpacing: -0.8 },
  wordmarkAccent: { color: GREEN },
  brandCaption: { fontSize: 8, fontWeight: '800', letterSpacing: 1.55, color: MUTED, marginTop: 4 },
  messageBlock: { marginTop: 42 },
  eyebrow: { color: GREEN, fontSize: 9, fontWeight: '800', letterSpacing: 1.4, marginBottom: 12 },
  headline: { color: INK, fontSize: 31, lineHeight: 38, fontWeight: '800', letterSpacing: -1.1 },
  headlineAccent: { color: GREEN },
  subtitle: { color: MUTED, fontSize: 13, lineHeight: 21, marginTop: 13, maxWidth: 340 },
  photoWrap: { flex: 1, minHeight: 190, maxHeight: 300, marginTop: 28, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  photoShade: { ...StyleSheet.absoluteFillObject },
  photoCaption: { position: 'absolute', bottom: 15, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 6 },
  photoCaptionText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  bottomSection: { paddingHorizontal: 25, paddingTop: 20, paddingBottom: 26 },
  primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: GREEN, borderRadius: 13, paddingVertical: 16 },
  primaryButtonText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  loginRow: { alignItems: 'center', paddingTop: 17 },
  loginText: { color: MUTED, fontSize: 12 },
  loginLink: { color: GREEN, fontWeight: '800' },
  footerNote: { textAlign: 'center', color: '#94a198', fontSize: 9, marginTop: 19, letterSpacing: 0.2 },
})
