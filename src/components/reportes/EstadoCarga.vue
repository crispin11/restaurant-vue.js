<script setup>
defineProps({cargando:Boolean,error:String,vacio:Boolean,texto:{type:String,default:'Sin ventas en este periodo'}})
defineEmits(['reintentar'])
</script>
<template><div v-if="cargando" role="status" aria-label="Cargando información" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div v-for="n in 4" :key="n" class="panel p-5 h-28 animate-pulse"><div class="h-3 w-2/3 rounded bg-slate-200"></div><div class="mt-4 h-7 w-3/4 rounded bg-slate-100"></div></div></div><div v-else-if="error" role="alert" class="panel border-red-200 p-4 space-y-3"><p class="text-red-800">{{error}}</p><button class="btn btn-light" @click="$emit('reintentar')">Reintentar</button></div><p v-else-if="vacio" class="panel p-5 text-center muted">{{texto}}</p></template>
