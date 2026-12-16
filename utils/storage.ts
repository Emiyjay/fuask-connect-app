import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

/**
 * Use browser storage on web and the platform secure store on native.
 * Browser localStorage is not encrypted; native builds continue to use SecureStore.
 */
export async function getItemAsync(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return globalThis.localStorage.getItem(key)
  }
  return SecureStore.getItemAsync(key)
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage.setItem(key, value)
    return
  }
  await SecureStore.setItemAsync(key, value)
}

export async function deleteItemAsync(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage.removeItem(key)
    return
  }
  await SecureStore.deleteItemAsync(key)
}
