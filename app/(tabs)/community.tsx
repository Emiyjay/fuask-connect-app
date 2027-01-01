import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAppTheme } from '../../context/ThemeContext'

const ITEMS = [
  { title: 'Discover students', subtitle: 'Find verified people across FUASK', icon: 'people-outline', route: '/community/discover' },
  { title: 'Connection requests', subtitle: 'Review invitations and pending requests', icon: 'person-add-outline', route: '/community/requests' },
  { title: 'My connections', subtitle: 'Your accepted campus connections', icon: 'git-network-outline', route: '/community/connections' },
  { title: 'Messages', subtitle: 'Chat with accepted connections', icon: 'chatbubbles-outline', route: '/messages' },
  { title: 'Clubs & societies', subtitle: 'Explore campus groups and activities', icon: 'ribbon-outline', route: '/(tabs)/clubs' }
] as const

export default function CommunityHubScreen() {
  const router = useRouter()
  const { colors } = useAppTheme()
  const styles = createStyles(colors)
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>FUASK CONNECT</Text>
      <Text style={styles.title}>Community</Text>
      <Text style={styles.subtitle}>Build your campus network, connect with verified students, and continue conversations securely.</Text>
      {ITEMS.map(item => (
        <TouchableOpacity key={item.title} style={styles.card} onPress={() => router.push(item.route as any)} accessibilityRole="button" accessibilityLabel={item.title}>
          <View style={styles.iconWrap}><Ionicons name={item.icon as any} size={23} color={colors.primary} /></View>
          <View style={styles.cardText}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.cardSubtitle}>{item.subtitle}</Text></View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      ))}
    </ScrollView>
  )
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, paddingBottom: 110 },
    eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginTop: 12 },
    title: { color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 6 },
    subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 20 },
    card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 15, marginBottom: 11 },
    iconWrap: { width: 44, height: 44, borderRadius: 13, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
    cardText: { flex: 1 },
    cardTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
    cardSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 4 }
  })
}
