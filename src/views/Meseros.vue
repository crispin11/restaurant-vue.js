<script setup>
import {fechaCorta} from '../utils/formato'
import { computed, onMounted, reactive, ref } from 'vue'
import { api, errorMessage } from '../utils/api'
import { useAuthStore } from '../stores/auth'
import { Plus, Search, Pencil, Trash2, UserCheck, UserX, X } from 'lucide-vue-next'
const auth = useAuthStore()
const users = ref([]), loading = ref(false), busy = ref(false), notice = ref(''), error = ref('')
const search = ref(''), status = ref('ALL'), modal = ref(false), editing = ref(null)
const form = reactive({name:'', email:'', password:''})
const filtered = computed(() => users.value.filter(u => u.role === 'MESERO').filter(u => {
 const match = `${u.name} ${u.email}`.toLowerCase().includes(search.value.toLowerCase())
 return match && (status.value === 'ALL' || String(u.isActive) === status.value)
}))
async function load() {
 loading.value = true; error.value = ''
 try { const { data } = await api.get('/users'); users.value = Array.isArray(data) ? data : []; if (!Array.isArray(data)) throw new Error('Formato de respuesta inesperado') }
 catch (e) { error.value = errorMessage(e) }
 finally { loading.value = false }
}
function openCreate() { editing.value = null; Object.assign(form,{name:'',email:'',password:''}); modal.value=true }
async function openEdit(u) {
 error.value=''; busy.value=true
 try {
  const {data} = await api.get(`/users/${u.id}`)
  editing.value=data.id; Object.assign(form,{name:data.name,email:data.email,password:''}); modal.value=true
 } catch(e) { error.value=errorMessage(e) }
 finally {busy.value=false}
}
async function save() {
 busy.value=true; error.value=''; notice.value=''
 try {
  if (editing.value != null) {
   const payload = {name:form.name.trim(),email:form.email.trim()}
   if (form.password) payload.password=form.password
   await api.patch(`/users/${editing.value}`,payload)
   notice.value='Mozo actualizado correctamente.'
  } else {
   await api.post('/users',{name:form.name.trim(),email:form.email.trim(),password:form.password,role:'MESERO'})
   notice.value='Mozo registrado correctamente.'
  }
  modal.value=false; await load()
 } catch(e) { error.value=errorMessage(e) }
 finally {busy.value=false}
}
async function toggle(u) {
 if (!confirm(`¿Deseas ${u.isActive?'desactivar':'activar'} a ${u.name}?`)) return
 busy.value=true; error.value=''; notice.value=''
 try { await api.patch(`/users/${u.id}/${u.isActive?'deactivate':'activate'}`); notice.value='Estado actualizado correctamente.'; await load() }
 catch(e) {error.value=errorMessage(e)} finally {busy.value=false}
}
async function remove(u) {
 if (u.id === auth.user?.id) return
 if (!confirm(`¿Eliminar definitivamente a ${u.name}? Esta acción no se puede deshacer.`)) return
 busy.value=true; error.value=''; notice.value=''
 try { await api.delete(`/users/${u.id}`); notice.value='Mozo eliminado correctamente.'; await load() }
 catch(e) {error.value=errorMessage(e)} finally {busy.value=false}
}
onMounted(load)
</script>
<template>
 <div class="mb-7 flex flex-wrap items-center justify-between gap-4"><div><p class="font-semibold text-ocean">PERSONAL</p><h1 class="text-3xl font-bold mt-1">Administrar mozos</h1><p class="mt-2 text-slate-500">Gestiona a tu equipo de atención.</p></div><button class="btn btn-primary flex items-center gap-2" @click="openCreate"><Plus :size="18"/> Nuevo mozo</button></div>
 <p v-if="notice" role="status" class="mb-4 rounded-xl bg-emerald-50 p-3 text-emerald-800">{{notice}}</p>
 <p v-if="error" role="alert" class="mb-4 rounded-xl bg-red-50 p-3 text-red-700">{{error}}</p>
 <section class="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-hidden">
  <div class="flex flex-wrap gap-3 p-5 border-b border-slate-100">
   <div class="relative flex-1 min-w-52"><Search :size="18" class="absolute left-3 top-3 text-slate-400"/><input v-model="search" class="field pl-10" placeholder="Buscar por nombre o correo..."/></div>
   <select v-model="status" class="field max-w-48"><option value="ALL">Todos los estados</option><option value="true">Activos</option><option value="false">Inactivos</option></select>
  </div>
  <div class="overflow-x-auto"><table class="w-full min-w-[760px] text-left text-sm">
   <thead class="bg-pearl text-slate-500"><tr><th class="p-4">ID</th><th class="p-4">Nombre</th><th class="p-4">Correo</th><th class="p-4">Estado</th><th class="p-4">Registro</th><th class="p-4">Acciones</th></tr></thead>
   <tbody><tr v-for="u in filtered" :key="u.id" class="border-t border-slate-100"><td class="p-4">{{u.id}}</td><td class="p-4 font-semibold">{{u.name}}</td><td class="p-4">{{u.email}}</td><td class="p-4"><span :class="u.isActive?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-600'" class="rounded-full px-3 py-1 font-medium">{{u.isActive?'Activo':'Inactivo'}}</span></td><td class="p-4">{{fechaCorta(u.createdAt)}}</td><td class="p-4"><div class="flex items-center gap-2"><button :disabled="busy" title="Editar" class="rounded-lg p-2 text-ocean hover:bg-ocean/10" @click="openEdit(u)"><Pencil :size="18"/></button><button :disabled="busy" :title="u.isActive?'Desactivar':'Activar'" class="rounded-lg p-2 text-amber-600 hover:bg-amber-50" @click="toggle(u)"><UserX v-if="u.isActive" :size="18"/><UserCheck v-else :size="18"/></button><button :disabled="busy || u.id===auth.user?.id" title="Eliminar" class="rounded-lg p-2 text-red-600 hover:bg-red-50" @click="remove(u)"><Trash2 :size="18"/></button></div></td></tr>
   <tr v-if="!loading && !filtered.length"><td colspan="6" class="p-10 text-center text-slate-500">No hay mozos que coincidan con los filtros.</td></tr>
   <tr v-if="loading"><td colspan="6" class="p-10 text-center text-slate-500">Cargando mozos...</td></tr>
   </tbody>
  </table></div>
 </section>
 <div v-if="modal" class="fixed inset-0 z-50 flex items-center justify-center bg-deep/50 p-4" @click.self="modal=false">
  <form @submit.prevent="save" class="w-full max-w-lg rounded-2xl bg-white p-7 shadow-2xl">
   <div class="mb-6 flex justify-between items-center"><h2 class="text-2xl font-bold">{{editing!=null?'Editar mozo':'Registrar mozo'}}</h2><button type="button" @click="modal=false"><X/></button></div>
   <label class="mb-2 block font-medium">Nombre completo</label><input v-model="form.name" class="field mb-4" required maxlength="120"/>
   <label class="mb-2 block font-medium">Correo electrónico</label><input v-model="form.email" type="email" class="field mb-4" required/>
   <label class="mb-2 block font-medium">Contraseña {{editing!=null?'(opcional)':''}}</label><input v-model="form.password" type="password" autocomplete="new-password" class="field mb-2" :required="editing==null" minlength="8"/>
   <p class="mb-6 text-xs text-slate-500">{{editing!=null?'Deja en blanco para conservar la contraseña actual.':'Mínimo 8 caracteres.'}}</p>
   <p v-if="error" role="alert" class="mb-4 text-red-700">{{error}}</p>
   <div class="flex justify-end gap-3"><button type="button" class="btn btn-light" @click="modal=false">Cancelar</button><button class="btn btn-primary" :disabled="busy">{{busy?'Guardando...':'Guardar mozo'}}</button></div>
  </form>
 </div>
</template>
