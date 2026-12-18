<script setup>
import Grafico from './Grafico.vue'
import {monto,numero,pct,metodo} from '../../utils/formato'
defineProps({filas:{type:Array,default:()=>[]}})
const colors=['#087E8B','#F4A340','#123B5D','#74B9C0','#64748b']
</script>
<template><div v-if="filas.length" class="space-y-4"><Grafico tipo="doughnut" :altura="205" :labels="filas.map(x=>metodo(x.metodo))" :series="[{label:'Monto',data:filas.map(x=>x.monto)}]"/><div class="overflow-x-auto"><table class="report-table w-full text-sm"><thead><tr><th>Método</th><th>Pedidos</th><th>Monto</th><th>%</th></tr></thead><tbody><tr v-for="(x,i) in filas" :key="x.metodo"><td><span class="inline-block size-3 rounded-full mr-1" :style="{background:colors[i%colors.length]}"></span>{{metodo(x.metodo)}}</td><td>{{numero(x.pedidos)}}</td><td class="font-semibold">{{monto(x.monto)}}</td><td>{{pct(x.porcentaje)}}</td></tr></tbody></table></div></div><p v-else class="muted py-4">Sin ventas en este periodo.</p></template>
