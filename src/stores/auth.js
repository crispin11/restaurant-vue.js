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

const CLAVE = 'marazul.sesion'
const ROLES = ['ADMIN','MESERO']

// Lee la fecha de vencimiento (exp) que viene dentro del token JWT.
function vencido(jwt) {
  try {
    const { exp } = JSON.parse(atob(jwt.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))
    return Boolean(exp) && Date.now() >= exp * 1000
  } catch { return false } // si no se puede leer, decide el backend (responde 401)
}
function leerSesion() {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE))
    if (sesion?.token && ROLES.includes(sesion.user?.role) && !vencido(sesion.token)) return sesion
    localStorage.removeItem(CLAVE)
  } catch { /* sin almacenamiento o dato dañado: se pide iniciar sesión */ }
  return null
}

export const useAuthStore = defineStore('auth', () => {
  const guardada = leerSesion()
  const token = ref(guardada?.token ?? null)
  const user = ref(guardada?.user ?? null)
  // Si en otra pestaña se inicia o cierra sesión, esta se actualiza.
  globalThis.window?.addEventListener('storage', e => {
    if ((e.key === CLAVE || e.key === null) && (leerSesion()?.token ?? null) !== token.value) window.location.reload()
  })
  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password })
    token.value = data.access_token
    try {
      const profile = await api.get('/auth/profile')
      if (!['ADMIN','MESERO'].includes(profile.data.role)) throw new Error('Rol no habilitado en este sistema.')
      user.value = profile.data
      try { localStorage.setItem(CLAVE, JSON.stringify({ token: token.value, user: user.value })) } catch { /* la sesión queda solo en memoria */ }
    } catch (error) {
      token.value = null
      user.value = null
      throw error
    }
  }
  function logout() { try { localStorage.removeItem(CLAVE) } catch {} token.value=null; user.value=null; useMesasStore().set([]); useProductosStore().set([]); usePedidoActualStore().set(null); usePedidosStore().set({data:[],total:0}); useImpresorasStore().set([]); useDashboardStore().limpiar(); useReporteVentasStore().limpiar() }
  return { token, user, login, logout }
})
