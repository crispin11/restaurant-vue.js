<script setup>
defineProps({value:Boolean,disabled:Boolean,onText:{type:String,default:'Activo'},offText:{type:String,default:'Inactivo'}})
defineEmits(['change'])
</script>
<template>
 <button type="button" role="switch" :aria-checked="value" :aria-label="value ? onText : offText" :disabled="disabled" @click="$emit('change', !value)" class="inline-flex items-center gap-2 text-xs font-semibold whitespace-nowrap">
  <span :class="value?'bg-ocean':'bg-slate-300'" class="relative inline-block h-6 w-11 rounded-full transition"><span :class="value?'translate-x-5':'translate-x-0'" class="absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow transition-transform"/></span>
  <span :class="value?'text-ocean':'text-slate-500'">{{value?onText:offText}}</span>
 </button>
</template>
