import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAppTheme } from '../context/ThemeContext'

type Props = { title: string; fallbackHref: '/home' | '/community' }

export default function FeatureHeader({ title, fallbackHref }: Props) {
  const router = useRouter()
  const { colors } = useAppTheme()

  function goBack() {
    if (router.canGoBack()) router.back()
    else router.replace(fallbackHref)
  }

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Go back from ${title}`}
        onPress={goBack}
        style={[styles.back, { backgroundColor: colors.surfaceAlt }]}
        hitSlop={8}
      >
        <Ionicons name="arrow-back" size={20} color={colors.text} />
      </TouchableOpacity>
      <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{title}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  back: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 16, fontWeight: '800' },
})
