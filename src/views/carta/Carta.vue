<script setup>
import {ref,onMounted,computed} from 'vue'
import {api} from '../../utils/api'
import {params,useListing,watchSearch} from '../../utils/carta'
import Feedback from '../../components/carta/Feedback.vue'
import Price from '../../components/carta/Price.vue'
import {Search,RefreshCw,BookOpen} from 'lucide-vue-next'
const groups=ref([]), categories=ref([]), buscar=ref(''), categoriaId=ref('')
const count=computed(()=>groups.value.reduce((sum,c)=>sum+c.productos.length,0))
const {loading,loadError,load}=useListing(async()=>{
 const query=params({buscar:buscar.value.trim(),categoriaId:categoriaId.value})
 const {data}=await api.get('/carta',{params:query})
 return ()=>{groups.value=data;if(!Object.keys(query).length)categories.value=data.map(c=>({id:c.id,nombre:c.nombre}))}
})
watchSearch([buscar,categoriaId],load)
onMounted(load)
function reset(){buscar.value='';categoriaId.value=''}
async function refresh(){
 if(categoriaId.value!==''||buscar.value.trim()){
  try { const {data}=await api.get('/carta');categories.value=data.map(c=>({id:c.id,nombre:c.nombre})) } catch(e) { /* filtered refresh will display request errors */ }
 }
 await load()
}
</script>
<template>
 <section class="relative rounded-3xl bg-deep p-5 sm:p-8 text-white mb-5"><div class="flex flex-wrap items-center justify-between gap-4"><div><p class="text-coral text-xs uppercase font-bold tracking-widest">MAR AZUL · CEVICHERÍA</p><h1 class="text-3xl font-bold mt-2 flex items-center gap-3"><BookOpen :size="28"/> Carta disponible</h1><p class="mt-2 text-slate-200 text-sm">Consulta los platos, tamaños y precios disponibles para atención.</p></div><button class="btn bg-white/10 text-white hover:bg-white/20 flex items-center gap-2" :disabled="loading" @click="refresh"><RefreshCw :size="18"/> Actualizar</button></div></section>
 <section class="panel p-4 mb-5"><div class="relative"><Search :size="20" class="absolute left-3 top-3 text-slate-400"/><input v-model="buscar" class="field pl-10" placeholder="Buscar ceviche, bebida, combo…" aria-label="Buscar platos"/></div><nav class="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Categorías"><button :class="categoriaId===''?'bg-ocean text-white':'bg-pearl text-deep'" class="btn whitespace-nowrap" @click="categoriaId=''">Todos</button><button v-for="c in categories" :key="c.id" :class="categoriaId===c.id?'bg-ocean text-white':'bg-pearl text-deep'" class="btn whitespace-nowrap" @click="categoriaId=c.id">{{c.nombre}}</button></nav></section>
 <Feedback :error="loadError" :loading="loading"/>
 <p class="muted mb-4" v-if="!loading&&!loadError">{{count}} productos disponibles</p>
 <section v-for="c in groups" :key="c.id" class="mb-7"><h2 class="text-xl font-bold mb-3 flex items-center gap-3"><span class="h-6 w-1 rounded-full bg-ocean"/>{{c.nombre}}</h2><div class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3"><article v-for="p in c.productos" :key="p.id" class="panel p-4 sm:p-5 flex flex-col gap-3"><div><div class="flex items-start justify-between gap-2"><h3 class="font-bold text-lg leading-snug">{{p.nombre}}</h3><span v-if="p.tipoProducto==='COMBO'" class="tag bg-orange-100 text-orange-800">Combo</span></div><p v-if="p.descripcion" class="muted mt-1">{{p.descripcion}}</p></div><div v-if="p.tipoProducto==='COMBO'" class="rounded-xl bg-pearl p-3"><p class="text-xs font-bold text-slate-500 mb-1">INCLUYE</p><p v-for="i in p.componentes" :key="i.id" class="text-sm">{{i.cantidad}} × {{i.producto.nombre}}</p></div><div class="mt-auto pt-3 border-t border-slate-100"><Price :producto="p" selector/></div></article></div></section>
 <div v-if="!loading&&!loadError&&!groups.length" class="panel p-8 text-center"><h2 class="font-bold">No encontramos platos</h2><p class="muted mt-2">Prueba otra búsqueda o consulta nuevamente la disponibilidad.</p><button class="btn btn-light mt-4" @click="reset">Ver toda la carta</button></div>
</template>
