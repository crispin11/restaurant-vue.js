<script setup>

import {computed,ref,onMounted,onBeforeUnmount} from 'vue'
import {useRouter,useRoute} from 'vue-router'
import {useAuthStore} from '../../stores/auth'
import {useMesasStore} from '../../stores/mesas'
import {errorMessage} from '../../services/api'
import Avisos from '../../components/operacion/Avisos.vue'
import {Armchair,RefreshCw,Combine} from 'lucide-vue-next'
const auth=useAuthStore(),store=useMesasStore(),router=useRouter()
const route=useRoute()
const filtro=ref('Todas'),unir=ref(false),seleccion=ref([]),error=ref('')
const admin=computed(()=>auth.user?.role==='ADMIN')
const activas=computed(()=>store.data.filter(m=>m.activa))
const visibles=computed(()=>store.data.filter(m=>filtro.value==='Inactivas'?!m.activa:m.activa&&(filtro.value==='Todas'||m.estado===(filtro.value==='Libres'?'LIBRE':'OCUPADA'))))
const grupos=computed(()=>{const g=[];for(const m of visibles.value){const existing=m.pedidoId&&m.estado==='OCUPADA'?g.find(x=>x.pedidoId===m.pedidoId):null;if(existing)existing.mesas.push(m);else g.push({...m,mesas:[m]})}return g})
let timer, fetching=false
async function load(){if(store.loading||fetching)return;fetching=true;try{await store.load();error.value='';seleccion.value=seleccion.value.filter(id=>activas.value.some(m=>m.id===id&&m.estado==='LIBRE'))}catch(e){error.value=errorMessage(e)}finally{fetching=false}}
onMounted(()=>{load();timer=setInterval(()=>{if(!document.hidden)load()},30000)})
onBeforeUnmount(()=>clearInterval(timer))
function nuevo(ids){router.push({name:'pedido-nuevo',query:{mesas:ids.join(',')}})}
function touch(m){if(!m.activa)return;if(unir.value){if(m.estado!=='LIBRE')return;seleccion.value=seleccion.value.includes(m.id)?seleccion.value.filter(x=>x!==m.id):[...seleccion.value,m.id]}else if(m.estado==='OCUPADA'&&m.pedidoId)router.push({name:'pedido-detalle',params:{id:m.pedidoId}});else if(m.estado==='LIBRE')nuevo([m.id])}
</script>
<template>
<div class="space-y-5">
<div class="flex flex-wrap items-center justify-between gap-3"><div><h1 class="heading">Mapa de mesas</h1><p class="muted">Toca una mesa para atender.</p></div><div class="flex flex-wrap gap-2"><button class="btn btn-light min-h-12" :disabled="store.loading" @click="load"><RefreshCw class="inline mr-1" :size="18"/>Actualizar</button><button class="btn btn-primary min-h-12" @click="unir=!unir;seleccion=[]"><Combine class="inline mr-1" :size="18"/>{{unir?'Cancelar unión':'Unir mesas'}}</button><RouterLink v-if="admin" to="/admin/mesas" class="btn btn-light min-h-12">Administrar</RouterLink></div></div>
<div class="grid grid-cols-3 gap-2 sm:gap-4"><div class="panel p-2 sm:p-4"><p class="muted">Activas</p><strong class="text-2xl sm:text-3xl">{{activas.length}}</strong></div><div class="rounded-2xl bg-green-100 p-2 sm:p-4 text-green-900"><p>Libres</p><strong class="text-2xl sm:text-3xl">{{activas.filter(m=>m.estado==='LIBRE').length}}</strong></div><div class="rounded-2xl bg-red-100 p-2 sm:p-4 text-red-900"><p>Ocupadas</p><strong class="text-2xl sm:text-3xl">{{activas.filter(m=>m.estado==='OCUPADA').length}}</strong></div></div>
<div class="flex flex-wrap gap-2"><button v-for="f in (admin?['Todas','Libres','Ocupadas','Inactivas']:['Todas','Libres','Ocupadas'])" :key="f" class="btn min-h-12" :class="f===filtro?'btn-primary':'btn-light'" @click="filtro=f">{{f}}</button></div>
<Avisos :notice="route.query.pagado?`Pedido ${route.query.pagado} pagado correctamente.`:undefined" :error="error" :loading="store.loading&&!store.data.length"/>
<div v-if="unir" class="rounded-xl bg-blue-100 p-4 flex flex-wrap items-center justify-between gap-3"><strong>{{seleccion.length}} mesas seleccionadas</strong><button class="btn btn-primary min-h-12" :disabled="seleccion.length<2" @click="nuevo(seleccion)">Crear pedido con estas mesas</button></div>
<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
<button v-for="m in grupos" :key="m.id" :disabled="!m.activa||(unir&&m.estado!=='LIBRE')" @click="touch(m)" class="min-w-0 min-h-32 rounded-2xl border p-2 sm:p-4 text-center transition active:scale-[.98]" :class="seleccion.includes(m.id)?'bg-ocean text-white border-ocean':!m.activa?'bg-slate-100 text-slate-500 border-slate-200':m.estado==='LIBRE'?'bg-green-50 text-green-900 border-green-200':'bg-red-50 text-red-900 border-red-200'"><Armchair :size="30" class="mx-auto mb-2"/><strong class="block text-lg sm:text-xl break-words">{{m.mesas.length>1?'Mesas':'Mesa'}} {{m.mesas.map(x=>x.nombre).join(' + ')}}</strong><span class="block font-semibold text-sm">{{seleccion.includes(m.id)?'SELECCIONADA':m.activa?m.estado:'INACTIVA'}}</span><span class="text-sm">{{m.mesas.reduce((s,x)=>s+x.capacidad,0)}} personas</span><small v-if="m.pedidoId" class="block">Pedido #{{m.pedidoId}}</small></button>
</div><p v-if="!store.loading&&!grupos.length" class="panel p-8 text-center muted">No hay mesas para mostrar.</p>
</div></template>
