import axios from 'axios'

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://api.emiyjay.com.ng'

const api = axios.create({
  baseURL: `${API_BASE_URL.replace(/\/+$/, '')}/api`,
  timeout: 15000,
})

export default api
