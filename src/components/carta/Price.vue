<script setup>
import { computed,ref } from 'vue'
import {soles} from '../../utils/carta'
const props=defineProps({producto:{type:Object,required:true},selector:Boolean})
const selected=ref('')
const options=computed(()=> (props.producto.presentaciones||[]).filter(p=>p.activo!==false))
const current=computed(()=>options.value.find(p=>String(p.id)===selected.value)||options.value[0])
</script>
<template>
 <div v-if="producto.tipoPrecio==='POR_PRESENTACION'">
  <template v-if="selector && options.length">
   <label class="label">Presentación<select class="field mt-1" :value="current?.id" @change="selected=$event.target.value"><option v-for="p in options" :key="p.id" :value="p.id">{{p.nombre}} · {{soles(p.precio)}}</option></select></label>
   <strong class="text-ocean">{{soles(current?.precio)}}</strong>
  </template>
  <div v-else><span class="font-semibold text-ocean">{{options.length ? 'Desde '+soles(Math.min(...options.map(p=>Number(p.precio)))) : 'Sin presentaciones activas'}}</span><p class="muted">{{options.length}} opciones</p></div>
 </div>
 <div v-else-if="producto.tipoPrecio==='VARIABLE'"><strong class="text-ocean">Precio variable</strong><p v-if="producto.precio!=null" class="muted">Base: {{soles(producto.precio)}}</p><p v-else class="muted">Consultar precio</p></div>
 <strong v-else class="text-ocean">{{soles(producto.precio)}}</strong>
</template>
