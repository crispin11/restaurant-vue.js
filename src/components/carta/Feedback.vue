<script setup>
defineProps({error:String,notice:String,loading:Boolean})
</script>
<template>
 <p v-if="error" role="alert" class="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{{error}}</p>
 <p v-if="notice" role="status" class="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{{notice}}</p>
 <p v-if="loading" role="status" class="mb-3 text-sm text-ocean animate-pulse">Cargando información…</p>
</template>
