<script setup>
import {formatoTiempo} from '../../composables/useCronometro'
defineProps({pedido:Object})
</script>
<template><p class="text-sm">Tiempo de registro: <strong>{{pedido?.tiempoRegistroSegundos==null?'Sin datos':formatoTiempo(pedido.tiempoRegistroSegundos)}}</strong></p></template>
