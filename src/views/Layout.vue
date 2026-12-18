<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute, RouterLink, RouterView } from 'vue-router'
import { useImpresorasStore } from '../stores/impresoras'
import { mockControl } from '../services/mock'
import { mockMode } from '../services/api'
import { useAuthStore } from '../stores/auth'
import { Fish, LayoutDashboard, Users, LogOut, Menu, X, BookOpen, Layers, Utensils, Package, LayoutGrid, ClipboardList, Printer, Settings, BarChart3 } from 'lucide-vue-next'
const auth = useAuthStore(), router = useRouter(), route = useRoute()
const open = ref(false)
const esAdmin = computed(() => auth.user?.role === 'ADMIN')
const item = (nombre, ruta, icono) => ({nombre, ruta, icono})
const mapa = item('Mapa de mesas', '/mesas', LayoutGrid)
const dashboard = item('Inicio', '/inicio', LayoutDashboard)
const carta = item('Carta disponible', '/carta', BookOpen)
const menuGroups = computed(() => esAdmin.value ? [
  { titulo:'Principal', items:[dashboard,item('Reportes','/reportes/ventas',BarChart3),item('Administrar mozos','/meseros',Users)] },
  { titulo:'Operaciones', items:[mapa,item('Pedidos','/pedidos',ClipboardList)] },
  { titulo:'Carta', items:[carta,item('Categorías','/categorias',Layers),item('Etiquetas de observación','/etiquetas',Layers),item('Productos','/productos',Utensils),item('Combos','/combos',Package)] },
  { titulo:'Configuración', items:[item('Administrar mesas','/admin/mesas',Settings),item('Impresoras','/admin/impresoras',Printer)] }
] : [{titulo:'Operaciones',items:[mapa,item('Nuevo pedido','/pedidos/nuevo',Utensils),item('Mis pedidos','/pedidos',ClipboardList),carta]}])
const titulo = computed(() => route.meta.title || menuGroups.value.flatMap(g => g.items).find(i => i.ruta === route.path)?.nombre || 'Panel de gestión')
const impresoras=useImpresorasStore()
const demo=ref({...mockControl})
let statusTimer, statusAbort, disposed=false
async function checkStatus(){
 if(statusAbort||disposed||!auth.token)return
 const ctrl=new AbortController();statusAbort=ctrl
 const timeout=setTimeout(()=>ctrl.abort(),10000)
 try{await impresoras.loadEstado(ctrl.signal)}catch{}finally{clearTimeout(timeout);if(statusAbort===ctrl)statusAbort=null}
}
const alertaImpresion=computed(()=>{
 const s=impresoras.estado;if(!s)return false
 if(s.agenteConectado===false)return true
 const lista=s.impresoras||[]
 const principal=lista.find(p=>p.esPredeterminada)||lista.find(p=>impresoras.data.some(x=>x.id===p.id&&x.esPredeterminada&&x.activa))
 // El contrato público no identifica la predeterminada: si no se conoce, alertar de cualquier desconexión.
 return principal?principal.estadoConexion==='SIN_CONEXION':lista.some(p=>p.estadoConexion==='SIN_CONEXION')
})
function cambiarDemo(){Object.assign(mockControl,demo.value);checkStatus()}
onMounted(()=>{checkStatus();statusTimer=setInterval(checkStatus,15000)})
onBeforeUnmount(()=>{disposed=true;clearInterval(statusTimer);statusAbort?.abort()})
function rutaActiva(ruta) {
  return (ruta==='/inicio'&&route.path==='/dashboard') || route.path === ruta || (ruta === '/pedidos' && route.path.startsWith('/pedidos/') && route.path !== '/pedidos/nuevo')
}
function logout() { auth.logout(); open.value = false; router.replace('/login') }
watch(() => route.path, () => { open.value = false })
</script>
<template>
  <div class="app-shell min-h-dvh bg-pearl xl:flex" :class="{'mobile-staff':!esAdmin}">
    <button v-if="open" class="fixed inset-0 z-40 bg-black/40 xl:hidden" aria-label="Cerrar menú" @click="open=false"></button>
    <aside :class="open ? 'translate-x-0' : '-translate-x-full xl:translate-x-0'"
      class="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col bg-deep text-white transition-transform duration-200 xl:sticky xl:top-0 xl:h-dvh">
      <div class="flex items-center justify-between p-6">
        <div class="flex items-center gap-3">
          <Fish :size="36" class="text-coral"/>
          <div><h1 class="text-xl font-bold">Mar Azul</h1><p class="text-xs text-slate-300">Sistema de gestión</p></div>
        </div>
        <button class="rounded-lg p-2 xl:hidden" aria-label="Cerrar menú" @click="open=false"><X :size="24"/></button>
      </div>
      <div class="mx-4 mb-4 rounded-xl bg-white/10 p-4">
        <p class="font-semibold">{{ auth.user?.name }}</p>
        <p class="mt-1 text-xs font-medium text-coral">{{ esAdmin ? 'ADMINISTRADOR' : 'MOZO' }}</p>
      </div>
      <nav class="flex-1 space-y-6 overflow-y-auto px-4 pb-4" aria-label="Menú principal">
        <div v-for="group in menuGroups" :key="group.titulo">
          <p class="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{{ group.titulo }}</p>
          <div class="space-y-1">
            <RouterLink v-for="item in group.items" :key="item.ruta" :to="item.ruta"
              :class="[rutaActiva(item.ruta) ? 'bg-ocean text-white' : 'text-slate-200 hover:bg-white/10', esAdmin ? 'min-h-11 text-sm' : 'min-h-15 text-base']"
              class="flex items-center gap-3 rounded-xl px-4 font-semibold transition-colors" @click="open=false">
              <component :is="item.icono" :size="esAdmin ? 20 : 25"/>
              {{ item.nombre }}
            </RouterLink>
          </div>
        </div>
      </nav>
      <div class="border-t border-white/10 p-4">
        <button class="flex min-h-14 w-full items-center gap-3 rounded-xl px-4 text-slate-200 hover:bg-white/10" @click="logout"><LogOut :size="22"/> Cerrar sesión</button>
      </div>
    </aside>
    <div class="min-w-0 flex-1">
      <div class="app-header sticky top-0 z-30"><div v-if="alertaImpresion" role="alert" class="bg-red-700 text-white px-4 py-3 font-semibold text-sm">Impresión no disponible: revisa que la PC de cocina esté encendida y la impresora conectada</div><header class="flex min-h-18 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
        <div class="flex min-w-0 items-center gap-3">
          <button class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-deep xl:hidden" aria-label="Abrir menú" :aria-expanded="open" @click="open=true"><Menu :size="26"/></button>
          <h2 class="truncate text-lg font-bold">{{ titulo }}</h2>
        </div>
        <div class="min-w-0 max-w-[40%] text-right"><p class="truncate text-sm font-semibold">{{ auth.user?.name }}</p><p class="text-xs font-bold text-ocean">{{ esAdmin ? 'Administrador' : 'Mozo' }}</p></div>
      </header></div>
      <main class="app-content min-w-0 p-3 sm:p-5 xl:p-8"><div v-if="mockMode" class="demo-banner mb-4 rounded-xl bg-amber-100 p-2 text-sm font-semibold text-amber-900">MODO DEMO · No se realizan pagos ni impresiones reales.<div class="flex flex-wrap gap-4 mt-2"><label class="flex items-center gap-2"><input type="checkbox" v-model="demo.desconectado" @change="cambiarDemo"/> Simular agente desconectado</label><label class="flex items-center gap-2"><input type="checkbox" v-model="demo.errorImpresion" @change="cambiarDemo"/> Simular error de impresión</label></div></div><RouterView :key="route.path"/></main>
      <nav v-if="!esAdmin" class="staff-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-slate-200 bg-white xl:hidden" aria-label="Accesos rápidos"><RouterLink v-for="i in [mapa,item('Nuevo pedido','/pedidos/nuevo',Utensils),item('Mis pedidos','/pedidos',ClipboardList)]" :key="i.ruta" :to="i.ruta" class="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold" :class="rutaActiva(i.ruta)?'text-ocean bg-pearl':'text-slate-600'"><component :is="i.icono" :size="23"/>{{i.nombre}}</RouterLink></nav>
    </div>
  </div>
</template>
