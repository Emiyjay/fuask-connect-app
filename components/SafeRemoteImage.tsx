import { useState } from 'react'
import { Image, ImageStyle, StyleProp, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

type SafeRemoteImageProps = {
  uri?: string | null
  style: StyleProp<ImageStyle>
  iconName?: keyof typeof Ionicons.glyphMap
}

export default function SafeRemoteImage({ uri, style, iconName = 'image-outline' }: SafeRemoteImageProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null)
  const validUri = typeof uri === 'string' && /^https:\/\//i.test(uri.trim())
  const shouldShowImage = validUri && failedUri !== uri

  if (!shouldShowImage) {
    return (
      <View style={[style, styles.fallback]} accessibilityLabel="Image unavailable">
        <Ionicons name={iconName} size={22} color="#8a929c" />
      </View>
    )
  }

  return (
    <Image
      source={{ uri: uri!.trim() }}
      style={style}
      resizeMode="cover"
      onError={() => setFailedUri(uri!)}
      accessibilityLabel="Uploaded image"
    />
  )
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: '#e9edf1',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  }
})
