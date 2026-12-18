import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import Login from '../views/Login.vue'
import Layout from '../views/Layout.vue'
import Dashboard from '../views/Dashboard.vue'
import Ventas from '../views/reportes/Ventas.vue'
import Meseros from '../views/Meseros.vue'
import Categorias from '../views/carta/Categorias.vue'
import Productos from '../views/carta/Productos.vue'
import Combos from '../views/carta/Combos.vue'
import Etiquetas from '../views/carta/Etiquetas.vue'
import Carta from '../views/carta/Carta.vue'
import { rutasOperacion } from './operacion'
const router = createRouter({
 history:createWebHistory(),
 routes:[
  { path:'/login', name:'login', component:Login },
  { path:'/', component:Layout, meta:{auth:true}, children:[
   { path:'', name:'raiz', redirect: () => useAuthStore().user?.role === 'MESERO' ? { name:'mapa-mesas' } : { name:'inicio' } },
   { path:'inicio', alias:'dashboard', name:'inicio', component:Dashboard, meta:{role:'ADMIN',title:'Inicio'} },
   { path:'reportes/ventas', name:'reporte-ventas', component:Ventas, meta:{role:'ADMIN',title:'Reportes'} },
   { path:'meseros', name:'meseros', component:Meseros, meta:{role:'ADMIN'} },
   { path:'etiquetas', component:Etiquetas, meta:{role:'ADMIN'} },
   { path:'categorias', name:'categorias', component:Categorias, meta:{role:'ADMIN'} },
   { path:'productos', name:'productos', component:Productos, meta:{role:'ADMIN'} },
   { path:'combos', name:'combos', component:Combos, meta:{role:'ADMIN'} },
   { path:'carta', name:'carta', component:Carta, meta:{title:'Carta disponible'} },
   ...rutasOperacion
  ]},
  { path:'/:pathMatch(.*)*', redirect:'/' }
 ]
})
router.beforeEach(to => {
 const auth = useAuthStore()
 const autenticado = Boolean(auth.token && auth.user && ['ADMIN','MESERO'].includes(auth.user.role))
 const inicio = auth.user?.role === 'MESERO' ? 'mapa-mesas' : 'inicio'
 if (to.matched.some(record => record.meta.auth) && !autenticado) return { name:'login' }
 if (to.meta.role && auth.user?.role !== to.meta.role) return { name:inicio }
 if (to.name === 'login' && autenticado) return { name:inicio }
 return true
})
export default router
