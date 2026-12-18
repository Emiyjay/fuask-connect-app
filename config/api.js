import axios from 'axios'
import { Platform } from 'react-native'
import { authStorage } from '../utils/authStorage'

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://api.emiyjay.com.ng'

const api = axios.create({
  baseURL: `${API_BASE_URL.replace(/\\/+$/, '')}/api`,
  timeout: 15000,
  withCredentials: Platform.OS === 'web',
})

api.interceptors.request.use(async config => {
  if (Platform.OS !== 'web') return config

  const method = String(config.method || 'get').toUpperCase()
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return config

  const csrfToken = await authStorage.getCsrfToken()
  if (csrfToken) {
    config.headers = config.headers || {}
    config.headers['X-CSRF-Token'] = csrfToken
  }
  return config
})

export default api
