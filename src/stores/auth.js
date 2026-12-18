import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../utils/api'
import { useMesasStore } from './mesas'
import { useProductosStore } from './productos'
import { usePedidoActualStore } from './pedidoActual'
import { usePedidosStore } from './pedidos'
import { useImpresorasStore } from './impresoras'
import { useDashboardStore } from './dashboard'
import { useReporteVentasStore } from './reporteVentas'
export const useAuthStore = defineStore('auth', () => {
  const token = ref(null)
  const user = ref(null)
  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password })
    token.value = data.access_token
    try {
      const profile = await api.get('/auth/profile')
      if (!['ADMIN','MESERO'].includes(profile.data.role)) throw new Error('Rol no habilitado en este sistema.')
      user.value = profile.data
    } catch (error) {
      token.value = null
      user.value = null
      throw error
    }
  }
  function logout() { token.value=null; user.value=null; useMesasStore().set([]); useProductosStore().set([]); usePedidoActualStore().set(null); usePedidosStore().set({data:[],total:0}); useImpresorasStore().set([]); useDashboardStore().limpiar(); useReporteVentasStore().limpiar() }
  return { token, user, login, logout }
})
