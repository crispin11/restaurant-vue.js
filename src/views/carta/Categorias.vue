<script setup>
import SelectorEtiquetas from "../../components/carta/SelectorEtiquetas.vue"
const etiquetaIds=ref([])
let etiquetasInicial=[]
import {ref,reactive,onMounted} from 'vue'
import {impresorasApi} from '../../services/operacion'
import {api} from '../../utils/api'
import {params,required,useFeedback,useListing,watchSearch} from '../../utils/carta'
import Feedback from '../../components/carta/Feedback.vue'
import Modal from '../../components/carta/Modal.vue'
import Toggle from '../../components/carta/Toggle.vue'
const rows=ref([]), buscar=ref(''), activo=ref(''), modal=ref(false), editing=ref(null)
const original=ref(null)
const form=reactive({nombre:'',descripcion:''})
const {busy,error,notice,run}=useFeedback()
const {loading,loadError,load}=useListing(async()=>{const {data}=await api.get('/categorias',{params:params({buscar:buscar.value.trim(),activo:activo.value})});return ()=>rows.value=data})
watchSearch([buscar,activo],load)
const impresoras=ref([]),asignacion=ref(null),impresoraId=ref(null)
async function loadPrinters(){try{impresoras.value=await impresorasApi.list()}catch(e){error.value='No se pudieron cargar las impresoras.'}}
onMounted(()=>{load();loadPrinters()})
function openPrinter(c){asignacion.value=c;impresoraId.value=c.impresoraId??null;error.value=''}
async function assign(){if(await run(()=>impresorasApi.asignar(asignacion.value.id,impresoraId.value),'Impresora asignada.')){asignacion.value=null;await load()}}
function openCreate(){etiquetaIds.value=[];etiquetasInicial=[];editing.value=null;original.value=null;Object.assign(form,{nombre:'',descripcion:''});error.value='';modal.value=true}
async function openEdit(c){await run(async()=>{const {data}=await api.get(`/categorias/${c.id}`);editing.value=data.id;original.value=data;etiquetaIds.value=[...(data.etiquetaIds||data.etiquetasPropias?.map(e=>e.id)||data.etiquetas?.map(e=>e.id)||[])];etiquetasInicial=[...etiquetaIds.value];Object.assign(form,{nombre:data.nombre,descripcion:data.descripcion??''});modal.value=true})}
async function save(){
 const ok=await run(async()=>{const body={nombre:required(form.nombre,'el nombre'),descripcion:form.descripcion.trim()};if(editing.value==null){const {data}=await api.post('/categorias',body);if(etiquetaIds.value.length)await api.put(`/categorias/${data.id}/etiquetas`,{etiquetaIds:etiquetaIds.value})}else {const delta=Object.fromEntries(Object.entries(body).filter(([k,v])=>v!==(original.value[k]??'')));if(Object.keys(delta).length)await api.patch(`/categorias/${editing.value}`,delta)}},'Categoría guardada.')
 if(ok){modal.value=false;await load()}
}
async function toggle(c,value){if(!value&&!confirm(`¿Desactivar ${c.nombre}? Sus productos dejarán de aparecer en la carta.`))return;if(await run(()=>api.patch(`/categorias/${c.id}/estado`,{activo:value}),'Estado actualizado.'))await load()}
async function remove(c){if(!confirm(`¿Eliminar ${c.nombre} definitivamente?`))return;if(await run(()=>api.delete(`/categorias/${c.id}`),'Categoría eliminada.'))await load()}
</script>
<template>
 <div class="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p class="muted font-semibold text-ocean">ADMINISTRACIÓN / CARTA</p><h1 class="heading">Categorías</h1><p class="muted mt-2">Organiza tu carta por grupos de platos y bebidas.</p></div><button class="btn btn-primary" :disabled="busy" @click="openCreate">+ Nueva categoría</button></div>
 <Feedback :error="modal?loadError:error||loadError" :notice="notice" :loading="loading"/>
 <section class="panel p-4 sm:p-5">
  <div class="mb-4 grid gap-3 sm:grid-cols-[1fr_180px]"><input v-model="buscar" class="field" aria-label="Buscar categoría" placeholder="Buscar categoría…"/><select v-model="activo" class="field" aria-label="Filtrar por estado"><option value="">Todos los estados</option><option value="true">Activas</option><option value="false">Inactivas</option></select></div>
  <div class="overflow-x-auto"><table class="w-full min-w-[600px] text-left text-sm"><thead class="bg-pearl text-slate-500"><tr><th class="p-3">Categoría</th><th class="p-3">Productos</th><th class="p-3">Impresora</th><th class="p-3">Estado</th><th class="p-3">Acciones</th></tr></thead><tbody><tr v-for="c in rows" :key="c.id" class="border-b border-slate-100"><td class="p-3"><strong>{{c.nombre}}</strong><p class="muted">{{c.descripcion}}</p></td><td class="p-3">{{c._count?.productos??'—'}}</td><td class="p-3"><button class="action" :disabled="busy" @click="openPrinter(c)">{{c.impresoraId==null?'Usar predeterminada':c.impresora?.nombre||impresoras.find(p=>p.id===c.impresoraId)?.nombre||'Impresora #'+c.impresoraId}} · Cambiar</button></td><td class="p-3"><Toggle :value="c.activo" :disabled="busy" @change="toggle(c,$event)"/></td><td class="p-3"><button class="action" :disabled="busy" @click="openEdit(c)">Editar</button><button class="action danger" :disabled="busy || c._count?.productos>0" @click="remove(c)">Eliminar</button></td></tr></tbody></table></div>
  <p v-if="!loading&&!rows.length" class="p-8 text-center muted">No se encontraron categorías.</p>
 </section>
 <Modal v-if="modal" :title="editing==null?'Nueva categoría':'Editar categoría'" :busy="busy" @close="modal=false"><Feedback :error="error"/><form class="space-y-4" @submit.prevent="save"><p v-if="editing!=null" class="muted">La API no permite consultar las asignaciones propias existentes. Edición de etiquetas deshabilitada para evitar pérdida de datos.</p><SelectorEtiquetas v-if="editing==null" v-model="etiquetaIds" /><label class="label">Nombre<input v-model="form.nombre" required maxlength="100" class="field mt-1"/></label><label class="label">Descripción (opcional)<textarea v-model="form.descripcion" maxlength="500" class="field mt-1" rows="3"/></label><div class="flex justify-end gap-2"><button type="button" class="btn btn-light" :disabled="busy" @click="modal=false">Cancelar</button><button class="btn btn-primary" :disabled="busy">{{busy?'Guardando…':'Guardar'}}</button></div></form></Modal>
<Modal v-if="asignacion" :title="'Impresora · '+asignacion.nombre" :busy="busy" @close="asignacion=null"><Feedback :error="error"/><form class="space-y-4" @submit.prevent="assign"><select v-model="impresoraId" class="field"><option :value="null">Usar predeterminada</option><option v-for="p in impresoras.filter(p=>p.activa)" :key="p.id" :value="p.id">{{p.nombre}}</option></select><button class="btn btn-primary w-full" :disabled="busy">Guardar asignación</button></form></Modal>
</template>
