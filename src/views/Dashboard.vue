<script setup>
import TiemposRegistro from "../components/reportes/TiemposRegistro.vue"
import {computed,ref,onMounted,onBeforeUnmount} from 'vue'
import {useDashboardStore} from '../stores/dashboard'
import {monto,numero,hora} from '../utils/formato'
import {actual} from '../utils/periodos'
import Indicador from '../components/reportes/Indicador.vue'
import Grafico from '../components/reportes/Grafico.vue'
import PagoGrafico from '../components/reportes/PagoGrafico.vue'
import EstadoCarga from '../components/reportes/EstadoCarga.vue'
const store=useDashboardStore(),d=computed(()=>store.datos),clock=ref(Date.now())
const minutes=computed(()=>store.actualizado?Math.max(0,Math.floor((clock.value-store.actualizado)/60000)):null)
const horas=Array.from({length:24},(_,i)=>i)
const serieHora=key=>horas.map(h=>d.value?.[key]?.find(x=>Number(String(x.hora).split(':')[0])===h)?.ventas??0)
const ocupacion=computed(()=>d.value?.mesas?.total?Math.min(100,Math.max(0,d.value.mesas.ocupadas/d.value.mesas.total*100)):0)
const mozos=computed(()=>[...(d.value?.mozosHoy||[])].sort((a,b)=>Number(b.ventas)-Number(a.ventas)))
const topMax=computed(()=>Math.max(1,...(d.value?.topProductosHoy||[]).map(x=>Number(x.cantidad)||0)))
const link=(periodo='dia')=>({name:'reporte-ventas',query:{periodo,fecha:actual(periodo)}})
const severidad=s=>({CRITICA:'bg-red-100 text-red-900',CRITICO:'bg-red-100 text-red-900',AVISO:'bg-amber-100 text-amber-900',INFO:'bg-blue-100 text-blue-900'})[String(s).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')]||'bg-blue-100 text-blue-900'
const periodoRegistro=ref("dia")
let timer
function actualizar(){clock.value=Date.now();if(!store.cargando)return store.cargar()}
function visible(){if(document.hidden){store.cancelar();clearInterval(timer)}else{actualizar();clearInterval(timer);timer=setInterval(actualizar,60000)}}
onMounted(()=>{store.limpiar();document.addEventListener('visibilitychange',visible);visible()})
onBeforeUnmount(()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);store.limpiar()})
function hasta(v){return typeof v==='string'&&/^\d{2}:\d{2}/.test(v)?v.slice(0,5):hora(v)}
</script>
<template><div class="space-y-5 reports-page">
<header class="flex flex-wrap justify-between items-center gap-3"><div><p class="text-ocean font-semibold text-xs uppercase tracking-wider">Mar Azul · Operaciones</p><h1 class="heading">Inicio</h1><p class="muted">Resumen de ventas y actividad del restaurante.</p></div><div class="flex flex-wrap items-center gap-3 no-print"><span class="muted" v-if="minutes!==null">Actualizado hace {{minutes}} min</span><button class="btn btn-primary" :disabled="store.cargando" @click="actualizar">{{store.cargando?'Actualizando…':'Actualizar'}}</button></div></header>
<EstadoCarga :cargando="store.cargando&&!d" :error="store.error" @reintentar="actualizar"/>
<template v-if="d"><label class="label">Período de registro<select v-model="periodoRegistro" class="field"><option value="dia">Hoy</option><option value="semana">Semana</option><option value="mes">Mes</option></select></label><TiemposRegistro :datos="d.tiemposRegistro?.[periodoRegistro]"/>
<div v-if="d.alertas?.length" class="grid gap-2 sm:grid-cols-2"><div v-for="(a,i) in d.alertas" :key="i" class="rounded-xl p-3 font-medium text-sm break-words" :class="severidad(a.severidad)">{{a.mensaje}}</div></div>
<p v-if="!Number(d.hoy?.pedidos)" class="rounded-xl bg-blue-50 text-blue-900 p-3">Aún no hay ventas hoy.</p>
<div class="grid grid-cols-1 min-[380px]:grid-cols-2 xl:grid-cols-4 gap-3">
<Indicador titulo="Ventas de hoy" :valor="monto(d.hoy?.ventas)" comparar :variacion="d.comparacion?.hoyVsMismoDiaSemanaPasada?.variacionPct" :texto="'vs semana pasada · hasta las '+hasta(d.comparacion?.hoyVsMismoDiaSemanaPasada?.hastaHora)" :link="link()"/>
<Indicador titulo="Pedidos pagados hoy" :valor="numero(d.hoy?.pedidos)" :link="link()"/>
<Indicador titulo="Ticket promedio" :valor="monto(d.hoy?.ticketPromedio)" :link="link()"/>
<Indicador titulo="Ventas del mes" :valor="monto(d.mes?.ventas)" comparar :variacion="d.mes?.variacionVsMesAnteriorPct" :texto="d.mes?.parcial?'vs mes anterior · parcial':'vs mes anterior'" :link="link('mes')"/>
</div>
<div class="grid gap-4 xl:grid-cols-2">
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Ventas por hora</h2><Grafico tipo="line" :labels="horas.map(h=>h+' h')" :series="[{label:'Hoy',data:serieHora('ventasPorHoraHoy')},{label:'Semana pasada',data:serieHora('ventasPorHoraSemanaPasada'),dashed:true}]"/></section>
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Últimos 7 días</h2><Grafico :labels="(d.ultimos7Dias||[]).map(x=>x.dia)" :series="[{label:'Ventas',data:(d.ultimos7Dias||[]).map(x=>x.ventas),colors:(d.ultimos7Dias||[]).map(x=>x.fecha===actual('dia')?'#087E8B':'#9bc9ce')}]"/></section>
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Métodos de pago de hoy</h2><PagoGrafico :filas="d.metodosPagoHoy"/></section>
<section class="panel p-4 min-w-0 space-y-3"><h2 class="font-bold text-lg">Top 5 productos de hoy</h2><p v-if="!d.topProductosHoy?.length" class="muted">Sin ventas hoy.</p><div v-for="x in (d.topProductosHoy||[]).slice(0,5)" :key="x.productoId"><div class="flex justify-between flex-wrap gap-1 text-sm"><strong>{{x.nombre}}</strong><span>{{numero(x.cantidad)}} uds. · {{monto(x.monto)}}</span></div><div class="mt-1 bg-slate-100 rounded-full h-2"><div class="bg-ocean h-2 rounded-full" :style="{width:Math.max(0,Math.min(100,Number(x.cantidad)/topMax*100||0))+'%'}"></div></div></div><RouterLink :to="link()" class="action inline-block">Ver reporte →</RouterLink></section>
<section class="panel p-4 min-w-0 space-y-4"><h2 class="font-bold text-lg">Estado del local</h2><RouterLink to="/mesas" class="block"><div class="flex justify-between gap-2 flex-wrap"><span>Mesas ocupadas / libres</span><strong>{{numero(d.mesas?.ocupadas)}} / {{numero(d.mesas?.libres)}}</strong></div><div class="h-3 rounded-full bg-green-100 mt-2"><div class="bg-coral h-3 rounded-full" :style="{width:ocupacion+'%'}"></div></div></RouterLink><RouterLink to="/pedidos" class="block border-t pt-3"><p class="muted">Pedidos abiertos</p><strong>{{numero(d.pedidosAbiertos?.cantidad)}} · {{monto(d.pedidosAbiertos?.monto)}}</strong><p v-if="d.pedidosAbiertos?.cantidad" class="muted">El más antiguo lleva {{numero(d.pedidosAbiertos.minutosMasAntiguo)}} min</p></RouterLink><RouterLink :to="link()" class="block border-t pt-3"><p class="text-amber-800">Anulaciones de hoy</p><strong>{{numero(d.hoy?.anulaciones?.cantidad)}} · {{monto(d.hoy?.anulaciones?.monto)}}</strong></RouterLink></section>
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Mozos de hoy</h2><div class="overflow-x-auto"><table class="report-table w-full text-sm"><thead><tr><th>Nombre</th><th>Pedidos</th><th>Ventas</th></tr></thead><tbody><tr v-for="m in mozos" :key="m.mozoId"><td>{{m.nombre}}</td><td>{{numero(m.pedidos)}}</td><td>{{monto(m.ventas)}}</td></tr></tbody></table></div><p v-if="!mozos.length" class="muted py-4">Sin ventas hoy.</p></section>
</div></template></div></template>
