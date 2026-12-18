<script setup>
import Variacion from './Variacion.vue'
defineProps({titulo:String,valor:String,variacion:[Number,String],comparar:Boolean,texto:String,link:Object,aviso:Boolean})
</script>
<template><component :is="link?'RouterLink':'article'" v-bind="link?{to:link}:{}" class="panel min-w-0 p-4 space-y-2" :class="[link?'block hover:border-ocean focus-visible:ring-2 focus-visible:ring-ocean':'',aviso?'border-amber-300 bg-amber-50':'']"><p class="muted font-semibold">{{titulo}}</p><p class="text-xl sm:text-2xl font-bold tabular-nums break-words">{{valor}}</p><Variacion v-if="comparar" :valor="variacion" :texto="texto"/><p v-else-if="texto" class="muted">{{texto}}</p></component></template>
