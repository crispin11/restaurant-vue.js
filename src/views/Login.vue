<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { mockMode } from '../services/api'
import { errorMessage } from '../utils/api'
import { Fish, LockKeyhole } from 'lucide-vue-next'
const email = ref(''), password = ref(''), loading = ref(false), error = ref('')
const auth = useAuthStore(), router = useRouter()
async function submit() {
 if (loading.value) return
 error.value = ''; loading.value = true
 try { await auth.login(email.value.trim(), password.value); await router.replace({ name: auth.user.role === 'MESERO' ? 'mapa-mesas' : 'inicio' }) }
 catch (e) { error.value = errorMessage(e) }
 finally { loading.value = false }
}
</script>
<template>
 <main class="min-h-screen grid lg:grid-cols-2">
  <section class="hidden lg:flex flex-col justify-between bg-deep p-14 text-white relative overflow-hidden">
   <div class="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-ocean/30"></div>
   <div class="flex items-center gap-3 text-2xl font-bold"><Fish :size="36"/> Mar Azul</div>
   <div class="relative"><div class="text-coral font-semibold mb-4">SISTEMA DE GESTIÓN</div><h1 class="text-6xl font-bold leading-tight">El sabor del mar,<br>el control de tu negocio.</h1><p class="mt-7 text-lg text-slate-200">Gestiona tu cevichería con simplicidad y frescura.</p></div>
   <p class="text-slate-300">Panel seguro para tu equipo</p>
  </section>
  <section class="flex items-center justify-center px-4 py-8 sm:px-6 sm:py-16">
   <form @submit.prevent="submit" class="w-full max-w-md rounded-3xl bg-white p-5 sm:p-8 shadow-xl shadow-deep/5">
    <div class="mb-7 flex items-center gap-3 text-ocean lg:hidden"><Fish :size="32"/><span class="text-xl font-bold">Mar Azul</span></div>
    <div class="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-ocean/10 text-ocean"><LockKeyhole :size="26"/></div>
    <h2 class="text-3xl font-bold">Bienvenido de nuevo</h2><p class="mt-2 mb-8 text-slate-500">Ingresa tus credenciales para continuar.</p>
    <p v-if="mockMode" class="mb-4 rounded-xl bg-amber-100 p-3 text-sm">Demo: admin@demo.test o mesero@demo.test · contraseña: demo1234</p><label class="block mb-2 font-medium">Correo electrónico</label><input v-model="email" class="field mb-5" type="email" autocomplete="username" required placeholder="correo@restaurante.com"/>
    <label class="block mb-2 font-medium">Contraseña</label><input v-model="password" class="field mb-5" type="password" autocomplete="current-password" required placeholder="••••••••"/>
    <p v-if="error" role="alert" class="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{{error}}</p>
    <button class="btn btn-primary w-full" :disabled="loading">{{ loading ? 'Ingresando...' : 'Iniciar sesión' }}</button>
   </form>
  </section>
 </main>
</template>
