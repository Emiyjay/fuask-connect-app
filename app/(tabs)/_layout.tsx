import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAppTheme } from '../../context/ThemeContext'

export default function TabsLayout() {
  const { colors } = useAppTheme()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { position: 'absolute', left: 14, right: 14, bottom: 10, height: 64, paddingTop: 7, paddingBottom: 7, borderRadius: 20, backgroundColor: colors.tabBar, borderTopWidth: 0, borderWidth: 1, borderColor: colors.border, elevation: 10, shadowColor: '#000', shadowOpacity: 0.10, shadowRadius: 14, shadowOffset: { width: 0, height: 5 } },
        tabBarItemStyle: { borderRadius: 14, marginHorizontal: 3 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginTop: 1 },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color == null || typeof color === 'number' ? '#64748b' : color} /> }} />
      <Tabs.Screen name="learn" options={{ title: 'Study', tabBarIcon: ({ color, size }) => <Ionicons name="book-outline" size={size} color={color == null || typeof color === 'number' ? '#64748b' : color} /> }} />
      <Tabs.Screen name="community" options={{ title: 'Community', tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color == null || typeof color === 'number' ? '#64748b' : color} /> }} />
      <Tabs.Screen name="clubs" options={{ href: null }} />
      <Tabs.Screen name="market" options={{ title: 'Market', tabBarIcon: ({ color, size }) => <Ionicons name="storefront-outline" size={size} color={color == null || typeof color === 'number' ? '#64748b' : color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color == null || typeof color === 'number' ? '#64748b' : color} /> }} />
    </Tabs>
  )
}
