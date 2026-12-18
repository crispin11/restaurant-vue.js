import axios from 'axios'
import { mockAdapter } from './mock'
export const mockMode = import.meta.env.VITE_USE_MOCK === 'true'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api', ...(mockMode ? {adapter:mockAdapter} : {}) })
api.interceptors.request.use(async config => {
  const { useAuthStore } = await import('../stores/auth')
  const auth = useAuthStore()
  if (auth.token) config.headers.Authorization = `Bearer ${auth.token}`
  return config
})
api.interceptors.response.use(r => r, async error => {
  if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
    const { useAuthStore } = await import('../stores/auth')
    useAuthStore().logout()
    const { default: router } = await import('../router')
    if (router.currentRoute.value.name !== 'login') router.replace({ name: 'login' })
  }
  return Promise.reject(error)
})
export function errorMessage(error) {
  const status = error.response?.status
  if (status === 403) return 'Acceso denegado: no tienes permisos.'
  const message = error.response?.data?.message
  return Array.isArray(message) ? message.join(', ') : (typeof message === 'string' ? message : (status === 409 ? 'Existe un conflicto con los datos o registros asociados.' : !error.response ? (error.message === 'Network Error' ? 'No se pudo conectar con el servidor.' : error.message || 'No se pudo completar la operación.') : 'No se pudo completar la operación.'))
}
