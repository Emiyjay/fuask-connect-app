import { useAppTheme } from '../context/ThemeContext'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { Stack } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'


export default function AboutScreen() {
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'About FUASK Connect' }} />
      <View style={styles.hero}>
        <View style={styles.logo}><Ionicons name="school-outline" size={30} color="#fff" /></View>
        <Text style={styles.title}>FUASK Connect</Text>
        <Text style={styles.subtitle}>A verified digital campus community for FUAS students.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Built for the campus</Text>
        <Text style={styles.body}>FUASK Connect brings academic resources, campus communication, student communities, marketplace activity, secure messaging, timetables, and Lost & Found into one institution-focused platform.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Core features</Text>
        {['Verified student identity', 'Cohort and campus communities', 'Secure end-to-end encrypted messaging', 'Learning materials and resources', 'Timetable and exam information', 'Campus marketplace', 'Lost & Found'].map((item) => (
          <View style={styles.feature} key={item}><Ionicons name="checkmark-circle" size={18} color={colors.primary} /><Text style={styles.featureText}>{item}</Text></View>
        ))}
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Your privacy matters</Text>
        <Text style={styles.body}>Messages are encrypted on your device before they are sent. The server stores the encrypted message payload rather than the plaintext message.</Text>
      </View>
      <Text style={styles.version}>FUASK Connect · Version 1.0</Text>
    </ScrollView>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  hero: { backgroundColor: colors.surface, borderRadius: 18, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  logo: { width: 62, height: 62, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19, marginTop: 5 },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 8 },
  body: { fontSize: 13, color: colors.textMuted, lineHeight: 20 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 7 },
  featureText: { flex: 1, fontSize: 13, color: colors.text },
  version: { textAlign: 'center', color: colors.textMuted, fontSize: 11, marginTop: 4 }
  })
}
