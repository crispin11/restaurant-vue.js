<script setup>
import {ref,reactive,computed,onMounted} from 'vue'
import {api,errorMessage} from '../../utils/api'
import {allProducts,money,required,soles,useFeedback,useListing} from '../../utils/carta'
import Feedback from '../../components/carta/Feedback.vue'
import Modal from '../../components/carta/Modal.vue'
import Toggle from '../../components/carta/Toggle.vue'
const rows=ref([]), categories=ref([]), products=ref([]), buscar=ref(''), status=ref(''), available=ref(''), componentSearch=ref(''), dialog=ref(false), editing=ref(null), original=ref(null)
const initial=()=>({nombre:'',descripcion:'',categoriaId:'',precio:'',activo:true,disponible:true,componentes:[]})
const form=reactive(initial())
const {busy,error,notice,run}=useFeedback()
const {loading,loadError,load}=useListing(async()=>{const {data}=await api.get('/combos');return ()=>rows.value=data})
onMounted(load)
const filtered=computed(()=>rows.value.filter(c=>(!buscar.value||c.nombre.toLowerCase().includes(buscar.value.toLowerCase().trim()))&&(!status.value||String(c.activo)===status.value)&&(!available.value||String(c.disponible)===available.value)))
const choices=computed(()=>products.value.filter(p=>p.activo&&p.tipoProducto==='INDIVIDUAL'&&!form.componentes.some(c=>c.productoId===p.id)&&`${p.nombre} ${p.categoria?.nombre??''}`.toLowerCase().includes(componentSearch.value.toLowerCase().trim())).slice(0,30))
const allowedCategories=computed(()=>categories.value.filter(c=>c.activo||c.id===original.value?.categoriaId))
async function prepare(c){
 await run(async()=>{
  const [cats,items,detail]=await Promise.all([api.get('/categorias'),allProducts(),c?api.get(`/combos/${c.id}`):Promise.resolve(null)])
  categories.value=cats.data;products.value=items;original.value=detail?.data??null;editing.value=original.value?.id??null;Object.assign(form,initial())
  if(original.value){const d=original.value;Object.assign(form,{nombre:d.nombre,descripcion:d.descripcion??'',categoriaId:d.categoriaId,precio:d.precio,activo:d.activo,disponible:d.disponible,componentes:d.componentes.map(x=>({productoId:x.productoId,cantidad:x.cantidad,nombre:x.producto.nombre}))})}
  componentSearch.value='';dialog.value=true
 })
}
function add(p){form.componentes.push({productoId:p.id,cantidad:1,nombre:p.nombre});componentSearch.value=''}
async function save(){
 const ok=await run(async()=>{
  const body={nombre:required(form.nombre,'el nombre'),descripcion:form.descripcion.trim()||null,categoriaId:Number(form.categoriaId),precio:money(form.precio),activo:form.activo,disponible:form.disponible,componentes:form.componentes.map(c=>({productoId:c.productoId,cantidad:Number(c.cantidad)}))}
  if(!body.categoriaId)throw new Error('Selecciona una categoría.')
  if(!body.componentes.length||body.componentes.some(c=>!Number.isInteger(c.cantidad)||c.cantidad<1))throw new Error('Agrega al menos un componente y utiliza cantidades enteras positivas.')
  if(editing.value==null)await api.post('/combos',body)
  else{
   const old=original.value
   const oldItems=old.componentes.map(c=>({productoId:c.productoId,cantidad:c.cantidad}))
   const delta=Object.fromEntries(Object.entries(body).filter(([k,v])=>k==='componentes'?JSON.stringify(v)!==JSON.stringify(oldItems):k==='precio'?Number(old.precio)!==v:old[k]!==v))
   if(delta.componentes&&body.componentes.some(c=>!products.value.find(p=>p.id===c.productoId)?.activo))throw new Error('Retira los componentes inactivos antes de guardar la nueva lista.')
   if(Object.keys(delta).length)await api.patch(`/combos/${editing.value}`,delta)
  }
 },'Combo guardado.')
 if(ok){dialog.value=false;await load()}
}
async function toggle(c,field,value){if(field==='activo'&&!value&&!confirm(`¿Desactivar ${c.nombre}?`))return;if(await run(()=>api.patch(`/combos/${c.id}/${field==='activo'?'estado':'disponibilidad'}`,{[field]:value}),'Combo actualizado.'))await load()}
async function remove(c){if(!confirm(`¿Eliminar ${c.nombre}? Los productos que lo componen se conservarán.`))return;if(await run(()=>api.delete(`/combos/${c.id}`),'Combo eliminado.'))await load()}
</script>
<template>
 <div class="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p class="muted font-semibold text-ocean">ADMINISTRACIÓN / CARTA</p><h1 class="heading">Combos</h1><p class="muted mt-2">Crea combinaciones con un precio propio y controla su disponibilidad.</p></div><button class="btn btn-primary" :disabled="busy" @click="prepare(null)">{{busy&&!dialog?'Cargando…':'+ Nuevo combo'}}</button></div>
 <Feedback :error="(dialog?'':error)||loadError" :notice="notice" :loading="loading"/>
 <div class="panel p-4 mb-5 grid gap-3 sm:grid-cols-3"><input v-model="buscar" class="field" aria-label="Buscar combo" placeholder="Buscar combo…"/><select v-model="status" class="field" aria-label="Estado"><option value="">Todos los estados</option><option value="true">Activos</option><option value="false">Inactivos</option></select><select v-model="available" class="field" aria-label="Disponibilidad"><option value="">Toda disponibilidad</option><option value="true">Disponibles</option><option value="false">Agotados</option></select></div>
 <div class="grid gap-4 xl:grid-cols-2"><article v-for="c in filtered" :key="c.id" class="panel p-5"><div class="flex justify-between gap-3 items-start"><div><p class="muted">{{c.categoria?.nombre}}</p><h2 class="text-lg font-bold">{{c.nombre}}</h2></div><strong class="text-xl text-ocean whitespace-nowrap">{{soles(c.precio)}}</strong></div><p v-if="c.descripcion" class="muted mt-2">{{c.descripcion}}</p><div class="rounded-xl bg-pearl p-3 my-4"><p class="text-xs font-bold uppercase text-slate-500 mb-2">Incluye</p><p v-for="item in c.componentes" :key="item.id" class="text-sm py-1">{{item.cantidad}} × {{item.producto?.nombre}}</p></div><div class="flex flex-wrap gap-4 items-center"><Toggle :value="c.activo" :disabled="busy" @change="toggle(c,'activo',$event)"/><Toggle :value="c.disponible" :disabled="busy" on-text="Disponible" off-text="Agotado" @change="toggle(c,'disponible',$event)"/></div><p v-if="c.componentes?.some(x=>x.producto?.activo===false||x.producto?.disponible===false||x.producto?.categoria?.activo===false)" class="mt-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-800">Hay componentes no disponibles para la carta.</p><div class="mt-4 border-t border-slate-100 pt-3 flex justify-end"><button class="action" :disabled="busy" @click="prepare(c)">Editar combo</button><button class="action danger" :disabled="busy" @click="remove(c)">Eliminar</button></div></article></div>
 <p v-if="!loading&&!filtered.length" class="panel p-8 text-center muted">No se encontraron combos.</p>
 <Modal v-if="dialog" :title="editing==null?'Nuevo combo':'Editar combo'" :busy="busy" @close="dialog=false"><Feedback :error="error"/><form class="space-y-4" @submit.prevent="save"><label class="label">Nombre<input v-model="form.nombre" required class="field mt-1"/></label><label class="label">Descripción (opcional)<textarea v-model="form.descripcion" rows="2" class="field mt-1"/></label><div class="grid gap-3 sm:grid-cols-2"><label class="label">Categoría<select v-model="form.categoriaId" required class="field mt-1"><option disabled value="">Seleccionar categoría</option><option v-for="c in allowedCategories" :key="c.id" :value="c.id">{{c.nombre}}</option></select></label><label class="label">Precio total (S/)<input v-model="form.precio" type="number" min="0" step=".01" required class="field mt-1"/><span class="muted">Precio independiente de los componentes.</span></label></div>
 <div class="rounded-xl border border-slate-200 p-3"><h3 class="font-bold">Componentes del combo</h3><p class="muted mb-3">Busca productos individuales, incluidos los exclusivos para combos.</p><div v-for="(c,i) in form.componentes" :key="c.productoId" class="flex items-center gap-2 border-b border-slate-100 py-2"><span class="flex-1 text-sm font-semibold">{{c.nombre}}<span v-if="products.find(p=>p.id===c.productoId)?.activo===false" class="block text-amber-700 text-xs">Inactivo</span></span><input v-model="c.cantidad" type="number" min="1" step="1" required class="field !w-20" :aria-label="'Cantidad de '+c.nombre"/><button type="button" class="action danger" @click="form.componentes.splice(i,1)">Quitar</button></div><p v-if="!form.componentes.length" class="muted py-2">Agrega al menos un producto.</p><input v-model="componentSearch" class="field mt-3" placeholder="Buscar producto para agregar…" aria-label="Buscar componentes"/><div class="mt-2 max-h-48 overflow-y-auto divide-y divide-slate-100"><button v-for="p in choices" :key="p.id" type="button" class="flex w-full items-center justify-between gap-3 p-2 text-left hover:bg-pearl" @click="add(p)"><span class="text-sm">{{p.nombre}} <span v-if="!p.visibleEnCarta" class="tag bg-slate-100">Interno</span><span v-if="!p.disponible" class="tag bg-amber-50 text-amber-800">Agotado</span></span><span class="font-bold text-ocean">+ Agregar</span></button><p v-if="!choices.length" class="muted p-2">Sin productos para agregar.</p></div></div>
 <div class="flex flex-wrap gap-4"><label class="flex items-center gap-2"><input v-model="form.activo" type="checkbox" class="check"/> Activo</label><label class="flex items-center gap-2"><input v-model="form.disponible" type="checkbox" class="check"/> Disponible</label></div><div class="flex justify-end gap-2"><button type="button" class="btn btn-light" :disabled="busy" @click="dialog=false">Cancelar</button><button class="btn btn-primary" :disabled="busy">{{busy?'Guardando…':'Guardar combo'}}</button></div></form></Modal>
</template>
