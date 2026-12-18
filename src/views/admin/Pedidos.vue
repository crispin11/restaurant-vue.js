<script setup>
import TiempoPedido from '../../components/operacion/TiempoPedido.vue'

import {ref,reactive,computed,onMounted,watch} from 'vue'
import {useAuthStore} from '../../stores/auth'
import {usePedidosStore} from '../../stores/pedidos'
import {useMesasStore} from '../../stores/mesas'
import {api} from '../../services/api'
import {soles,fecha,estados,colorEstado,useOperacion} from '../../utils/operacion'
import Avisos from '../../components/operacion/Avisos.vue'
const auth=useAuthStore(),store=usePedidosStore(),mesas=useMesasStore(),usuarios=ref([])
const admin=computed(()=>auth.user?.role==='ADMIN'),f=reactive({estado:'',mesaId:'',mozoId:'',desde:'',hasta:'',page:1,limit:20})
const {busy,error,run}=useOperacion()
const pages=computed(()=>Math.max(1,Math.ceil(store.data.total/f.limit)))
function load(){return run(()=>store.load({...f,...(!admin.value?{mozoId:''}:{})}))}
function search(){f.page=1;load()}
function page(n){f.page=n;load()}
onMounted(async()=>{store.set({data:[],total:0});await load();await mesas.load().catch(()=>{});if(admin.value)try{usuarios.value=(await api.get('/users')).data}catch{}})
</script>
<template><div class="space-y-4"><div class="flex flex-wrap justify-between items-center gap-2"><div><h1 class="heading">{{admin?'Pedidos':'Mis pedidos'}}</h1><p class="muted">Consulta pedidos activos e historial.</p></div><RouterLink to="/pedidos/nuevo" class="btn btn-primary min-h-12">+ Nuevo pedido</RouterLink></div><div class="panel p-4 space-y-3"><div class="flex flex-wrap gap-2"><button v-for="s in ['',...estados]" :key="s" class="btn" :class="f.estado===s?'btn-primary':'btn-light'" :disabled="busy" @click="f.estado=s;search()">{{s||'Todos'}}</button></div><form class="grid gap-2 sm:grid-cols-2 xl:grid-cols-5 items-end" @submit.prevent="search"><label class="label">Mesa<select v-model="f.mesaId" class="field"><option value="">Todas</option><option v-for="m in mesas.data" :key="m.id" :value="m.id">{{m.nombre}}</option></select></label><label v-if="admin" class="label">Mozo<select v-model="f.mozoId" class="field"><option value="">Todos</option><option v-for="u in usuarios" :key="u.id" :value="u.id">{{u.name}}</option></select></label><label class="label">Desde<input v-model="f.desde" type="date" class="field" :max="f.hasta||undefined"/></label><label class="label">Hasta<input v-model="f.hasta" type="date" class="field" :min="f.desde||undefined"/></label><button class="btn btn-primary mb-1" :disabled="busy">Filtrar</button></form></div><Avisos :error="error" :loading="store.loading"/>
<div class="panel overflow-x-auto" :class="admin?'hidden lg:block':'hidden'"><table class="w-full text-sm text-left min-w-[750px]"><thead class="bg-pearl"><tr><th class="p-3">Código</th><th>Mesas</th><th>Mozo</th><th>Fecha</th><th>Productos</th><th>Total</th><th>Estado</th><th>Acción</th></tr></thead><tbody><tr v-for="p in store.data.data" :key="p.id" class="border-t border-slate-100"><td class="p-3 font-bold">{{p.codigo}}</td><td>{{p.mesas.map(m=>m.nombre).join(' + ')}}</td><td>{{p.mozo?.nombre}}</td><td>{{fecha(p.createdAt)}}<TiempoPedido :pedido="p"/></td><td>{{p.items?.reduce((s,i)=>s+i.cantidad,0)??'—'}}</td><td>{{soles(p.total)}}</td><td><span class="tag" :class="colorEstado(p.estado)">{{p.estado}}</span></td><td><RouterLink :to="'/pedidos/'+p.id" class="action">Ver detalle</RouterLink></td></tr></tbody></table></div>
<div class="grid gap-3 sm:grid-cols-2" :class="admin?'lg:hidden':''"><RouterLink v-for="p in store.data.data" :key="p.id" :to="'/pedidos/'+p.id" class="panel p-4 space-y-2"><div class="flex justify-between gap-2"><strong>{{p.codigo}}</strong><span class="tag" :class="colorEstado(p.estado)">{{p.estado}}</span></div><TiempoPedido :pedido="p"/><p>Mesas {{p.mesas.map(m=>m.nombre).join(' + ')}}</p><p class="muted">{{p.mozo?.nombre}} · {{fecha(p.createdAt)}}</p><div class="flex justify-between"><strong>{{soles(p.total)}}</strong><span class="text-ocean font-semibold">Ver detalle →</span></div></RouterLink></div>
<p v-if="!store.loading&&!store.data.data.length" class="panel p-8 text-center muted">No se encontraron pedidos.</p><div class="flex flex-wrap gap-2 justify-between items-center"><button class="btn btn-light" :disabled="busy||f.page<=1" @click="page(f.page-1)">Anterior</button><span class="muted">{{f.page}} / {{pages}} · {{store.data.total}} pedidos</span><button class="btn btn-light" :disabled="busy||f.page>=pages" @click="page(f.page+1)">Siguiente</button></div></div></template>
