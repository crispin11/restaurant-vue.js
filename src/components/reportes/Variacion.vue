<script setup>
import {computed} from 'vue'
import {finito,pct} from '../../utils/formato'
const props=defineProps({valor:[Number,String],texto:String})
const n=computed(()=>finito(props.valor)?Number(props.valor):null)
</script>
<template><div class="text-xs font-medium break-words" :class="n===null||n===0?'text-slate-500':n>0?'text-green-700':'text-red-700'"><span v-if="n===null">— Sin datos previos</span><span v-else>{{n>0?'↑':n<0?'↓':'→'}} {{pct(Math.abs(n))}}</span><p v-if="texto" class="mt-1 font-normal text-slate-500">{{texto}}</p></div></template>
