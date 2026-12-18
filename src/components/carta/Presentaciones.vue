<script setup>
import {ref,reactive,onMounted} from 'vue'
import {api} from '../../utils/api'
import {money,required,soles,useFeedback,useListing} from '../../utils/carta'
import Feedback from './Feedback.vue'
import Toggle from './Toggle.vue'
const props=defineProps({producto:Object})
const emit=defineEmits(['changed'])
const rows=ref([]), editing=ref(null), form=reactive({nombre:'',precio:''})
const {busy,error,notice,run}=useFeedback()
const {loading,loadError,load}=useListing(async()=>{const {data}=await api.get(`/productos/${props.producto.id}/presentaciones`);return ()=>rows.value=data})
onMounted(load)
function reset(){editing.value=null;form.nombre='';form.precio=''}
function edit(p){editing.value=p.id;form.nombre=p.nombre;form.precio=p.precio}
async function refresh(){await load();emit('changed')}
async function save(){if(await run(async()=>{const body={nombre:required(form.nombre,'el nombre'),precio:money(form.precio)};if(editing.value==null)await api.post(`/productos/${props.producto.id}/presentaciones`,body);else await api.patch(`/presentaciones/${editing.value}`,body)},'Presentación guardada.')){reset();await refresh()}}
async function toggle(p,value){if(await run(()=>api.patch(`/presentaciones/${p.id}/estado`,{activo:value}),'Estado actualizado.'))await refresh()}
async function remove(p){if(!confirm(`¿Eliminar la presentación ${p.nombre}?`))return;if(await run(()=>api.delete(`/presentaciones/${p.id}`),'Presentación eliminada.')){if(editing.value===p.id)reset();await refresh()}}
</script>
<template>
 <Feedback :error="error||loadError" :notice="notice" :loading="loading"/>
 <p class="muted mb-4">Gestiona tamaños y precios de {{producto.nombre}}. Un producto publicado necesita al menos una presentación activa.</p>
 <div class="space-y-2"><div v-for="p in rows" :key="p.id" class="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-3"><div class="flex-1 min-w-32"><strong>{{p.nombre}}</strong><p class="text-ocean font-semibold">{{soles(p.precio)}}</p></div><Toggle :value="p.activo" :disabled="busy" @change="toggle(p,$event)"/><button class="action" :disabled="busy" @click="edit(p)">Editar</button><button class="action danger" :disabled="busy" @click="remove(p)">Eliminar</button></div><p v-if="!rows.length&&!loading" class="muted">Todavía no hay presentaciones.</p></div>
 <form class="mt-5 rounded-xl bg-pearl p-4" @submit.prevent="save"><h3 class="font-bold mb-3">{{editing==null?'Agregar presentación':'Editar presentación'}}</h3><div class="grid gap-3 sm:grid-cols-2"><label class="label">Nombre<input v-model="form.nombre" required class="field mt-1" placeholder="Ej. Mediana"/></label><label class="label">Precio (S/)<input v-model="form.precio" required type="number" min="0" step=".01" class="field mt-1"/></label></div><div class="mt-3 flex gap-2 justify-end"><button v-if="editing!=null" type="button" class="btn btn-light" :disabled="busy" @click="reset">Cancelar</button><button class="btn btn-primary" :disabled="busy">{{busy?'Guardando…':'Guardar presentación'}}</button></div></form>
</template>
