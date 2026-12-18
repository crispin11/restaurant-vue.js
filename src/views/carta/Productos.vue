<script setup>
import SelectorEtiquetas from "../../components/carta/SelectorEtiquetas.vue"
const etiquetaIds=ref([])
let etiquetasInicial=[]
import {ref,reactive,onMounted,computed} from 'vue'
import {api,errorMessage} from '../../utils/api'
import {tipos,params,money,required,useFeedback,useListing,watchSearch} from '../../utils/carta'
import Feedback from '../../components/carta/Feedback.vue'
import Modal from '../../components/carta/Modal.vue'
import Toggle from '../../components/carta/Toggle.vue'
import Price from '../../components/carta/Price.vue'
import Presentaciones from '../../components/carta/Presentaciones.vue'
const rows=ref([]), categories=ref([]), categoryError=ref(''), page=ref(1), meta=ref({total:0,page:1,totalPages:1}), filters=reactive({buscar:'',categoriaId:'',activo:'',disponible:''})
const dialog=ref(''), editing=ref(null), original=ref(null), selected=ref(null), quick=ref('')
const initial=()=>({nombre:'',descripcion:'',categoriaId:'',tipoPrecio:'FIJO',precio:'',activo:true,disponible:true,visibleEnCarta:true,presentaciones:[]})
const form=reactive(initial())
const {busy,error,notice,run}=useFeedback()
const {loading,loadError,load}=useListing(async()=>{const {data}=await api.get('/productos',{params:params({...filters,buscar:filters.buscar.trim(),page:page.value,limit:20})});return ()=>{rows.value=data.data;meta.value=data.meta}})
watchSearch(()=>({...filters}),()=>{page.value=1;load()})
async function loadCategories(){categoryError.value='';try{const {data}=await api.get('/categorias');categories.value=data}catch(e){categoryError.value=errorMessage(e)}}
onMounted(()=>{load();loadCategories()})
const allowedCategories=computed(()=>categories.value.filter(c=>c.activo||c.id===original.value?.categoriaId))
function openCreate(){etiquetaIds.value=[];etiquetasInicial=[];editing.value=null;original.value=null;Object.assign(form,initial());error.value='';dialog.value='form'}
async function openEdit(p){await run(async()=>{const {data}=await api.get(`/productos/${p.id}`);editing.value=data.id;original.value=data;etiquetaIds.value=[...(data.etiquetaIds||data.etiquetasPropias?.map(e=>e.id)||data.etiquetas?.map(e=>e.id)||[])];etiquetasInicial=[...etiquetaIds.value];Object.assign(form,initial(),{nombre:data.nombre,descripcion:data.descripcion??'',categoriaId:data.categoriaId,tipoPrecio:data.tipoPrecio,precio:data.precio??'',activo:data.activo,disponible:data.disponible,visibleEnCarta:data.visibleEnCarta});dialog.value='form'})}
function addPresentation(){form.presentaciones.push({nombre:'',precio:''})}
async function save(){
 const ok=await run(async()=>{
  const body={nombre:required(form.nombre,'el nombre'),descripcion:form.descripcion.trim()||null,categoriaId:Number(form.categoriaId),tipoPrecio:form.tipoPrecio,activo:form.activo,disponible:form.disponible,visibleEnCarta:form.visibleEnCarta}
  if(!Number.isInteger(body.categoriaId)||body.categoriaId<1)throw new Error('Selecciona una categoría.')
  if(form.tipoPrecio==='FIJO')body.precio=money(form.precio)
  if(form.tipoPrecio==='VARIABLE')body.precio=money(form.precio,true)
  if(form.tipoPrecio==='POR_PRESENTACION'){
   if(editing.value==null){body.presentaciones=form.presentaciones.map(p=>({nombre:required(p.nombre,'el nombre de la presentación'),precio:money(p.precio)}));if(body.activo&&body.disponible&&body.visibleEnCarta&&!body.presentaciones.length)throw new Error('Agrega al menos una presentación para publicar el producto.')}
   if(editing.value!=null&&body.activo&&body.disponible&&body.visibleEnCarta&&!original.value.presentaciones?.some(p=>p.activo))throw new Error('Guarda el producto sin publicar y agrega una presentación activa antes de publicarlo.')
  }
  if(editing.value==null){const {data}=await api.post('/productos',body);if(etiquetaIds.value.length)await api.put(`/productos/${data.id}/etiquetas`,{etiquetaIds:etiquetaIds.value})}
  else{
   if(form.tipoPrecio!=='POR_PRESENTACION'&&original.value.presentaciones?.length)throw new Error('Elimina primero las presentaciones asociadas desde su administración.')
   const delta=Object.fromEntries(Object.entries(body).filter(([k,v])=>k==='precio'?(v!==null?Number(original.value[k])!==v||original.value[k]==null:original.value[k]!=null):original.value[k]!==v))
   if(Object.keys(delta).length)await api.patch(`/productos/${editing.value}`,delta)
  }
 },'Producto guardado.')
 if(ok){dialog.value='';await load()}
}
function openPrice(p){selected.value=p;quick.value=p.precio??'';error.value='';dialog.value='price'}
async function savePrice(){if(await run(()=>api.patch(`/productos/${selected.value.id}/precio`,{precio:money(quick.value)}),'Precio actualizado.')){dialog.value='';await load()}}
function openPresentations(p){selected.value=p;error.value='';dialog.value='presentaciones'}
async function toggle(p,field,value){if(field==='activo'&&!value&&!confirm(`¿Desactivar ${p.nombre}?`))return;const route=field==='activo'?'estado':'disponibilidad';if(await run(()=>api.patch(`/productos/${p.id}/${route}`,{[field]:value}),'Producto actualizado.'))await load()}
async function remove(p){if(!confirm(`¿Eliminar ${p.nombre} definitivamente? Es preferible desactivarlo si tiene relaciones.`))return;if(await run(()=>api.delete(`/productos/${p.id}`),'Producto eliminado.')){if(rows.value.length===1&&page.value>1)page.value--;await load()}}
function turnPage(n){page.value=n;load()}
</script>
<template>
 <div class="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p class="muted font-semibold text-ocean">ADMINISTRACIÓN / CARTA</p><h1 class="heading">Productos</h1><p class="muted mt-2">Actualiza precios, platos agotados y presentaciones en pocos pasos.</p></div><button class="btn btn-primary" :disabled="busy" @click="openCreate">+ Nuevo producto</button></div>
 <Feedback :error="(dialog?'':error)||loadError||categoryError" :notice="notice" :loading="loading"/>
 <section class="panel p-4 sm:p-5">
  <div class="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><input v-model="filters.buscar" aria-label="Buscar productos" class="field" placeholder="Buscar plato…"/><select v-model="filters.categoriaId" aria-label="Categoría" class="field"><option value="">Todas las categorías</option><option v-for="c in categories" :key="c.id" :value="c.id">{{c.nombre}}</option></select><select v-model="filters.activo" aria-label="Estado" class="field"><option value="">Todos los estados</option><option value="true">Activos</option><option value="false">Inactivos</option></select><select v-model="filters.disponible" aria-label="Disponibilidad" class="field"><option value="">Toda disponibilidad</option><option value="true">Disponibles</option><option value="false">Agotados</option></select></div>
  <div class="overflow-x-auto"><table class="w-full min-w-[900px] text-left text-sm"><thead class="bg-pearl text-slate-500"><tr><th class="p-3">Producto</th><th class="p-3">Precio</th><th class="p-3">Estado</th><th class="p-3">Disponibilidad</th><th class="p-3">En carta</th><th class="p-3">Acciones</th></tr></thead><tbody><tr v-for="p in rows" :key="p.id" class="border-b border-slate-100"><td class="p-3"><strong>{{p.nombre}}</strong><p class="muted">{{p.categoria?.nombre}}</p></td><td class="p-3"><Price :producto="p"/><button v-if="p.tipoPrecio!=='POR_PRESENTACION'" class="action !px-0" :disabled="busy" @click="openPrice(p)">Cambiar precio</button><button v-else class="action !px-0" :disabled="busy" @click="openPresentations(p)">Presentaciones</button></td><td class="p-3"><Toggle :value="p.activo" :disabled="busy" @change="toggle(p,'activo',$event)"/></td><td class="p-3"><Toggle :value="p.disponible" :disabled="busy" on-text="Disponible" off-text="Agotado" @change="toggle(p,'disponible',$event)"/></td><td class="p-3"><span :class="p.visibleEnCarta?'bg-emerald-50 text-emerald-800':'bg-slate-100 text-slate-600'" class="tag">{{p.visibleEnCarta?'Visible':'Oculto'}}</span></td><td class="p-3"><button class="action" :disabled="busy" @click="openEdit(p)">Editar</button><button class="action danger" :disabled="busy" @click="remove(p)">Eliminar</button></td></tr></tbody></table></div>
  <p v-if="!loading&&!rows.length" class="p-8 text-center muted">No se encontraron productos.</p>
  <div class="mt-4 flex flex-wrap items-center justify-between gap-3"><p class="muted">{{meta.total}} productos · Página {{meta.page}} de {{Math.max(1,meta.totalPages)}}</p><div class="flex gap-2"><button class="btn btn-light" :disabled="loading||page<=1" @click="turnPage(page-1)">Anterior</button><button class="btn btn-light" :disabled="loading||page>=meta.totalPages" @click="turnPage(page+1)">Siguiente</button></div></div>
 </section>
 <Modal v-if="dialog==='form'" :title="editing==null?'Nuevo producto':'Editar producto'" :busy="busy" @close="dialog=''"><Feedback :error="error||categoryError"/><form class="space-y-4" @submit.prevent="save"><p v-if="editing!=null" class="muted">La API no permite consultar las asignaciones propias existentes. Edición de etiquetas deshabilitada para evitar pérdida de datos.</p><SelectorEtiquetas v-if="editing==null" v-model="etiquetaIds" :heredadas="categories.find(c=>c.id===Number(form.categoriaId))?.etiquetasDisponibles||[]"/>
  <label class="label">Nombre<input v-model="form.nombre" required class="field mt-1" placeholder="Ej. Ceviche mixto"/></label><label class="label">Descripción (opcional)<textarea v-model="form.descripcion" class="field mt-1" rows="2"/></label>
  <div class="grid gap-3 sm:grid-cols-2"><label class="label">Categoría<select v-model="form.categoriaId" required class="field mt-1"><option disabled value="">Seleccionar categoría</option><option v-for="c in allowedCategories" :key="c.id" :value="c.id">{{c.nombre}}{{c.activo?'':' (inactiva)'}}</option></select></label><label class="label">Tipo de precio<select v-model="form.tipoPrecio" class="field mt-1"><option v-for="(label,key) in tipos" :key="key" :value="key">{{label}}</option></select></label></div>
  <label v-if="form.tipoPrecio!=='POR_PRESENTACION'" class="label">{{form.tipoPrecio==='FIJO'?'Precio (S/)':'Precio base opcional (S/)'}}<input v-model="form.precio" :required="form.tipoPrecio==='FIJO'" type="number" min="0" step=".01" class="field mt-1"/><span v-if="form.tipoPrecio==='VARIABLE'" class="muted">El precio final se determinará al registrar el pedido.</span></label>
  <div v-else class="rounded-xl bg-pearl p-4"><h3 class="font-bold mb-2">Presentaciones</h3><template v-if="editing==null"><div v-for="(p,i) in form.presentaciones" :key="i" class="mb-2 grid gap-2 grid-cols-[1fr_100px_auto]"><input v-model="p.nombre" required class="field" aria-label="Nombre de presentación" placeholder="Tamaño"/><input v-model="p.precio" required type="number" min="0" step=".01" class="field" aria-label="Precio de presentación" placeholder="S/"/><button type="button" class="action danger" @click="form.presentaciones.splice(i,1)">✕</button></div><button type="button" class="action" @click="addPresentation">+ Agregar presentación</button></template><p v-else class="muted">Guarda los cambios y administra las variantes desde el botón Presentaciones de la tabla. Si aún no tiene variantes, mantén el producto sin publicar.</p></div>
  <fieldset class="rounded-xl border border-slate-200 p-3 space-y-3"><legend class="px-2 font-semibold">Publicación y disponibilidad</legend><label class="flex gap-2 items-center"><input v-model="form.activo" type="checkbox" class="check"/> Activo en catálogo</label><label class="flex gap-2 items-center"><input v-model="form.disponible" type="checkbox" class="check"/> Disponible para venta</label><label class="flex gap-2 items-center"><input v-model="form.visibleEnCarta" type="checkbox" class="check"/> Visible individualmente en la carta</label><p class="muted">Desmarca visibilidad si solo se vende dentro de combos.</p></fieldset>
  <div class="flex justify-end gap-2"><button type="button" class="btn btn-light" :disabled="busy" @click="dialog=''">Cancelar</button><button class="btn btn-primary" :disabled="busy||!allowedCategories.length">{{busy?'Guardando…':'Guardar producto'}}</button></div>
 </form></Modal>
 <Modal v-if="dialog==='price'" title="Cambiar precio" :busy="busy" @close="dialog=''"><Feedback :error="error"/><form class="space-y-4" @submit.prevent="savePrice"><p class="font-semibold">{{selected.nombre}}</p><label class="label">Nuevo precio (S/)<input v-model="quick" required type="number" min="0" step=".01" class="field mt-1"/></label><button class="btn btn-primary w-full" :disabled="busy">Guardar precio</button></form></Modal>
 <Modal v-if="dialog==='presentaciones'" title="Administrar presentaciones" @close="dialog=''"><Presentaciones :producto="selected" @changed="load"/></Modal>
</template>
