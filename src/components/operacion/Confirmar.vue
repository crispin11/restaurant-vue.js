<script setup>
import {ref} from 'vue'
import Modal from '../carta/Modal.vue'
const props=defineProps({title:String,text:String,motivo:Boolean,busy:Boolean,error:String})
const emit=defineEmits(['close','confirm'])
const reason=ref('')
</script>
<template><Modal :title="title" :busy="busy" @close="emit('close')"><form class="space-y-4" @submit.prevent="emit('confirm',reason.trim())"><p>{{text}}</p><p v-if="error" role="alert" class="rounded-xl bg-red-50 p-3 text-red-800">{{error}}</p><label v-if="motivo" class="label">Motivo<textarea v-model="reason" required class="field mt-2" rows="3"/></label><div class="flex justify-end gap-2"><button type="button" class="btn btn-light" :disabled="busy" @click="emit('close')">Cancelar</button><button class="btn bg-red-700 text-white" :disabled="busy||(motivo&&!reason.trim())">Confirmar</button></div></form></Modal></template>
