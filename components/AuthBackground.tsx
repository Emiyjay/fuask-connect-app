import { ReactNode, useEffect, useRef, useState } from 'react'
import { useAppTheme } from '../context/ThemeContext'
import { View, Animated, StyleSheet, ScrollView } from 'react-native'

const WATERMARK_OPACITY = 0.07

// Add more images here later to turn this into a true rotating slideshow:
const SLIDES = [require('../assets/images/logo.png')]

export default function AuthBackground({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme()
  const [index, setIndex] = useState(0)
  const opacity = useRef(new Animated.Value(WATERMARK_OPACITY)).current

  useEffect(() => {
    if (SLIDES.length <= 1) return
    const timer = setInterval(() => {
      Animated.timing(opacity, { toValue: 0, duration: 800, useNativeDriver: true }).start(() => {
        setIndex(prev => (prev + 1) % SLIDES.length)
        Animated.timing(opacity, { toValue: WATERMARK_OPACITY, duration: 800, useNativeDriver: true }).start()
      })
    }, 6000)
    return () => clearInterval(timer)
  }, [opacity])

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View pointerEvents="none" style={styles.backgroundLayer}>
        <Animated.Image source={SLIDES[index]} style={[styles.bgImage, { opacity }]} />
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        alwaysBounceHorizontal={false}
      >
        <View style={styles.contentInner}>{children}</View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', overflow: 'hidden' },
  scroll: { flex: 1, width: '100%' },
  backgroundLayer: { ...StyleSheet.absoluteFillObject },
  bgImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    resizeMode: 'contain',
    alignSelf: 'center',
    top: 0,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  contentInner: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
})
