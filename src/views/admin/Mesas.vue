<script setup>
import {ref,reactive,onMounted} from 'vue'
import {useMesasStore} from '../../stores/mesas'
import {mesasApi} from '../../services/operacion'
import {useOperacion} from '../../utils/operacion'
import Modal from '../../components/carta/Modal.vue'
import Avisos from '../../components/operacion/Avisos.vue'
const store=useMesasStore(),{busy,error,notice,run}=useOperacion()
const modal=ref(false),editing=ref(null),form=reactive({nombre:'',capacidad:4})
const load=()=>run(()=>store.load())
onMounted(load)
function open(m){editing.value=m||null;Object.assign(form,{nombre:m?.nombre||'',capacidad:m?.capacidad||4});modal.value=true;error.value=''}
async function save(){if(!form.nombre.trim()||!Number.isInteger(form.capacidad)||form.capacidad<1)return;if(await run(async()=>{const b={nombre:form.nombre.trim(),capacidad:form.capacidad};if(editing.value)await mesasApi.update(editing.value.id,b);else await mesasApi.create(b);modal.value=false;await store.load()},'Mesa guardada.'))modal.value=false}
async function toggle(m){if(!m.activa||confirm(`¿Desactivar mesa ${m.nombre}?`))await run(async()=>{await mesasApi.update(m.id,{activa:!m.activa});await store.load()},'Estado actualizado.')}
</script>
<template><div class="space-y-4"><div class="flex justify-between gap-3 flex-wrap"><div><h1 class="heading">Administrar mesas</h1><p class="muted">Configura las mesas del restaurante.</p></div><button class="btn btn-primary" :disabled="busy" @click="open()">+ Nueva mesa</button></div><Avisos :error="modal?'':error" :notice="notice" :loading="store.loading"/><div class="panel overflow-x-auto"><table class="w-full text-left min-w-[520px]"><thead class="bg-pearl"><tr><th class="p-4">Mesa</th><th>Capacidad</th><th>Estado</th><th>Acciones</th></tr></thead><tbody><tr v-for="m in store.data" :key="m.id" class="border-t border-slate-100"><td class="p-4 font-semibold">{{m.nombre}}</td><td>{{m.capacidad}}</td><td>{{m.activa?m.estado:'INACTIVA'}}</td><td><button class="action" :disabled="busy" @click="open(m)">Editar</button><button class="action" :disabled="busy||(m.activa&&m.estado==='OCUPADA')" @click="toggle(m)">{{m.activa?'Desactivar':'Activar'}}</button></td></tr></tbody></table><p v-if="!store.data.length&&!store.loading" class="p-6 muted">No hay mesas.</p></div><Modal v-if="modal" :title="editing?'Editar mesa':'Nueva mesa'" :busy="busy" @close="modal=false"><Avisos :error="error"/><form class="space-y-4" @submit.prevent="save"><label class="label">Nombre<input v-model="form.nombre" required class="field"/></label><label class="label">Capacidad<input v-model.number="form.capacidad" type="number" min="1" step="1" required class="field"/></label><button class="btn btn-primary w-full" :disabled="busy">Guardar</button></form></Modal></div></template>
