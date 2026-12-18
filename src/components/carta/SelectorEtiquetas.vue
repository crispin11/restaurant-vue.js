<script setup>
import {ref,onMounted} from 'vue'
import {api,errorMessage} from '../../services/api'
const props=defineProps({modelValue:Array,heredadas:{type:Array,default:()=>[]}});const emit=defineEmits(['update:modelValue']);const rows=ref([]),loading=ref(true),error=ref('');onMounted(async()=>{try{const r=(await api.get('/etiquetas-observacion')).data;rows.value=Array.isArray(r)?r:r.data}catch(e){error.value=errorMessage(e)}finally{loading.value=false}})
function toggle(id){const a=props.modelValue||[];emit('update:modelValue',a.includes(id)?a.filter(x=>x!==id):[...a,id])}
</script>
<template><fieldset class="space-y-2"><legend class="font-bold">Etiquetas disponibles</legend><p v-if="loading">Cargando…</p><p v-if="error" class="text-red-700">{{error}}</p><p v-if="!loading&&!rows.length&&!error">No hay etiquetas disponibles.</p><div v-for="e in heredadas" :key="e.id">🔒 {{e.nombre}} (heredada)</div><label v-for="e in rows.filter(x=>x.activa&&!heredadas.some(h=>h.id===x.id))" :key="e.id" class="flex gap-2 items-center min-h-11"><input type="checkbox" :checked="modelValue?.includes(e.id)" @change="toggle(e.id)"/>{{e.nombre}}</label></fieldset></template>
