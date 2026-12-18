<script setup>
import { useRoute } from 'vue-router'
import { Construction } from 'lucide-vue-next'
const route = useRoute()
</script>
<template>
  <section class="panel p-10 text-center">
    <div class="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-ocean/10">
      <Construction :size="40" class="text-ocean"/>
    </div>
    <h1 class="heading">{{ route.meta.title }}</h1>
    <p class="mt-3 text-slate-500">Módulo pendiente de implementación.</p>
    <RouterLink to="/dashboard" class="btn btn-light mt-6 inline-block">Volver al inicio</RouterLink>
  </section>
</template>
