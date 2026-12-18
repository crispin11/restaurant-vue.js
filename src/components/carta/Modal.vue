<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
const props=defineProps({title:String,busy:Boolean})
const emit=defineEmits(['close'])
const dialog=ref(null)
let previous
onMounted(()=>{previous=document.activeElement;dialog.value.showModal()})
onBeforeUnmount(()=>previous?.focus?.())
</script>
<template>
 <Teleport to="body">
 <dialog ref="dialog" @cancel.prevent="!busy && emit('close')" class="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl bg-white p-0 text-deep shadow-2xl backdrop:bg-deep/50 max-h-[90dvh] overflow-y-auto">
  <header class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-3 sm:p-5"><h2 class="text-xl font-bold">{{title}}</h2><button type="button" aria-label="Cerrar" class="btn btn-light" :disabled="busy" @click="emit('close')">✕</button></header>
  <div class="p-3 sm:p-5"><slot/></div>
 </dialog>
 </Teleport>
</template>
