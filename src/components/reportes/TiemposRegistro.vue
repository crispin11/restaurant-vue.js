<script setup>
import Indicador from './Indicador.vue'
import {formatoTiempo} from '../../composables/useCronometro'
defineProps({datos:Object})
</script>
<template><div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Indicador titulo="Tiempo promedio de registro" :valor="(datos?.promedioRegistroSegundos==null?'Sin datos':formatoTiempo(datos?.promedioRegistroSegundos))"/><Indicador titulo="Pedidos medidos" :valor="String(datos?.pedidosMedidos??'Sin datos')"/><Indicador titulo="Pedido más rápido" :valor="(datos?.pedidoMasRapido?.segundos==null?'Sin datos':formatoTiempo(datos?.pedidoMasRapido?.segundos))"/><Indicador titulo="Pedido más lento" :valor="(datos?.pedidoMasLento?.segundos==null?'Sin datos':formatoTiempo(datos?.pedidoMasLento?.segundos))"/></div></template>
