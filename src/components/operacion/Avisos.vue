<script setup>
defineProps({error:String,notice:String,warning:String,loading:Boolean})
</script>
<template>
<div class="space-y-2" aria-live="polite">
<p v-if="loading" class="muted">Cargando…</p>
<p v-if="error" role="alert" class="rounded-xl bg-red-50 p-3 text-red-800">{{error}}</p>
<p v-if="notice" class="rounded-xl bg-green-50 p-3 text-green-800">{{notice}}</p>
<p v-if="warning" role="alert" class="rounded-xl bg-amber-100 p-3 text-amber-900">{{warning}}</p>
</div>
</template>
