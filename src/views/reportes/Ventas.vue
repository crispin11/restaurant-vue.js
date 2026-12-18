<script setup>
import TiemposRegistro from "../../components/reportes/TiemposRegistro.vue"
import {computed,ref,watch,onBeforeUnmount} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {useReporteVentasStore} from '../../stores/reporteVentas'
import {reportesApi} from '../../services/reportes'
import {errorMessage} from '../../services/api'
import {monto,numero,pct,fecha,fechaCorta,metodo,hoyLima} from '../../utils/formato'
import {tiposPeriodo,normalizar,actual,desplazar,limites} from '../../utils/periodos'
import Grafico from '../../components/reportes/Grafico.vue'
import PagoGrafico from '../../components/reportes/PagoGrafico.vue'
import Indicador from '../../components/reportes/Indicador.vue'
import EstadoCarga from '../../components/reportes/EstadoCarga.vue'
const route=useRoute(),router=useRouter(),store=useReporteVentasStore()
const filtro=computed(()=>normalizar(route.query)),d=computed(()=>store.datos)
const limite=ref(10),page=ref(1),pageAn=ref(1),comparar=ref(false),tab=ref('top'),abierto=ref(false),ordenMozo=ref('ventas'),desc=ref(true),exportando=ref(false),errorExport=ref('')
const desde=ref(''),hasta=ref(''),fechaInput=ref('')
let exportCtrl
const canNext=computed(()=>limites(filtro.value).hasta<hoyLima())
const prevText=computed(()=>d.value?.comparacion?.parcial?'vs el mismo tramo del periodo anterior':'vs periodo anterior')
const serie=computed(()=>{const s=d.value?.serie||[];const a=[{label:'Ventas',data:s.map(x=>x.ventas)}];if(comparar.value&&s.some(x=>x.ventasAnterior!=null))a.push({label:'Periodo anterior',data:s.map(x=>x.ventasAnterior??null),dashed:true});return a})
const hasComparison=computed(()=>d.value?.serie?.some(x=>x.ventasAnterior!=null))
const productos=computed(()=>tab.value==='top'?d.value?.topProductos||[]:d.value?.menosVendidos||[])
const mozos=computed(()=>[...(d.value?.porMozo||[])].sort((a,b)=>{const key=ordenMozo.value;return (key==='nombre'?String(a[key]).localeCompare(String(b[key]),'es'):Number(a[key])-Number(b[key]))*(desc.value?-1:1)}))
const pages=computed(()=>Math.max(1,Math.ceil((store.pedidos?.total||0)/20)))
const pagesAn=computed(()=>Math.max(1,Math.ceil((store.anulaciones?.total||0)/20)))
function navegar(p){router.push({name:'reporte-ventas',query:normalizar(p)})}
function elegir(tipo){navegar(tipo==='personalizado'?{periodo:tipo,desde:hoyLima(),hasta:hoyLima()}:{periodo:tipo,fecha:actual(tipo)})}
function mover(n){const p=desplazar(filtro.value,n);if(n>0&&p.periodo==='personalizado'&&p.hasta>hoyLima())p.hasta=hoyLima();navegar(p)}
function aplicarRango(){if(desde.value&&hasta.value&&desde.value<=hasta.value&&hasta.value<=hoyLima())navegar({periodo:'personalizado',desde:desde.value,hasta:hasta.value})}
function load(){store.cargar(filtro.value,limite.value)}
function loadPedidos(){store.cargarPedidos(page.value)}
function loadAn(){store.cargarAnulaciones(pageAn.value)}
watch(()=>JSON.stringify(filtro.value),()=>{
 store.cancelar();exportCtrl?.abort();errorExport.value='';page.value=1;pageAn.value=1;fechaInput.value=filtro.value.fecha||'';desde.value=filtro.value.desde||hoyLima();hasta.value=filtro.value.hasta||hoyLima()
 // carga de detalle tras fijar filtros en el store
 load();loadPedidos();if(abierto.value)loadAn()
 const clean=filtro.value
 if(Object.keys(clean).some(k=>route.query[k]!==clean[k])||Object.keys(route.query).some(k=>!(k in clean)))router.replace({name:'reporte-ventas',query:clean})
},{immediate:true})
watch(limite,load)
function abrirAn(){abierto.value=!abierto.value;if(abierto.value)loadAn()}
function sortMozo(k){if(ordenMozo.value===k)desc.value=!desc.value;else{ordenMozo.value=k;desc.value=k!=='nombre'}}
function textInsight(x){if(x==null)return 'Sin datos';if(typeof x!=='object')return String(x);const label=x.etiqueta??x.hora??x.dia??x.fecha??x.mes??x.nombre;return [label,x.ventas!=null?monto(x.ventas):null].filter(v=>v!=null).join(' · ')||'Sin datos'}
function mesasText(x){return Array.isArray(x)?x.map(m=>typeof m==='object'?m.nombre:m).join(' + '):x??'—'}
function mozoText(x){return typeof x==='object'?x?.nombre||'—':x??'—'}
function metodosText(x){return Array.isArray(x)?x.map(m=>metodo(typeof m==='object'?m.metodo:m)).join(', '):metodo(x)}
function itemsText(x){return Array.isArray(x)?numero(x.reduce((s,i)=>s+Number(i.cantidad||0),0)):numero(x)}
async function exportar(formato){
 if(exportando.value)return
 exportando.value=true;errorExport.value='';const c=new AbortController();exportCtrl=c
 try{
  const blob=await reportesApi.exportar({...filtro.value,formato},c.signal)
  if(c.signal.aborted)return
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`mar-azul-ventas-${filtro.value.fecha||filtro.value.desde}.${formato}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }catch(e){if(!c.signal.aborted){let msg=errorMessage(e);try{const b=e.response?.data;if(b instanceof Blob){const j=JSON.parse(await b.text());msg=Array.isArray(j.message)?j.message.join(', '):j.message||msg}}catch{}errorExport.value=msg}}
 finally{if(exportCtrl===c){exportando.value=false;exportCtrl=null}}
}
function imprimir(){window.print()}
onBeforeUnmount(()=>{exportCtrl?.abort();store.limpiar()})
</script>
<template><div class="reports-page space-y-5">
<header class="flex flex-wrap justify-between gap-3 items-start"><div><p class="text-ocean text-xs font-bold uppercase">Mar Azul · Reportes</p><h1 class="heading">Reporte de ventas</h1><p class="muted">Ventas, rendimiento y pedidos del periodo.</p></div><div class="flex flex-wrap gap-2 no-print"><button class="btn btn-light" :disabled="exportando||!d" @click="exportar('xlsx')">{{exportando?'Exportando…':'Excel (.xlsx)'}}</button><button class="btn btn-light" :disabled="exportando||!d" @click="exportar('csv')">CSV</button><button class="btn btn-primary" :disabled="!d||store.cargando" @click="imprimir">Imprimir / PDF</button></div></header>
<p v-if="errorExport" role="alert" class="bg-red-50 text-red-800 rounded-xl p-3 no-print">{{errorExport}}</p>
<section class="panel p-3 sm:p-4 space-y-3 no-print"><div class="flex gap-2 overflow-x-auto pb-1" aria-label="Periodo"><button v-for="t in tiposPeriodo" :key="t.id" class="btn whitespace-nowrap min-h-11" :class="filtro.periodo===t.id?'btn-primary':'btn-light'" @click="elegir(t.id)">{{t.label}}</button></div><div class="flex flex-wrap items-end gap-2">
<button class="btn btn-light" @click="mover(-1)">‹ Anterior</button><button class="btn btn-light" :disabled="!canNext" @click="mover(1)">Siguiente ›</button><button class="btn btn-light" @click="elegir(filtro.periodo)">{{tiposPeriodo.find(t=>t.id===filtro.periodo)?.actual}}</button>
<template v-if="filtro.periodo==='personalizado'"><label class="label min-w-0">Desde<input v-model="desde" type="date" class="field" :max="hoyLima()"/></label><label class="label min-w-0">Hasta<input v-model="hasta" type="date" class="field" :min="desde" :max="hoyLima()"/></label><button class="btn btn-primary" :disabled="!desde||!hasta||desde>hasta||hasta>hoyLima()" @click="aplicarRango">Aplicar</button></template>
<label v-else class="label min-w-0"> {{filtro.periodo==='anio'?'Año':filtro.periodo==='semana'?'Día de la semana':'Periodo'}}<input v-if="filtro.periodo==='anio'" v-model="fechaInput" type="number" min="1900" :max="actual('anio')" class="field w-32" @change="navegar({periodo:filtro.periodo,fecha:String(fechaInput)})"/><input v-else v-model="fechaInput" :type="filtro.periodo==='mes'?'month':'date'" :max="filtro.periodo==='mes'?actual('mes'):hoyLima()" class="field" @change="navegar({periodo:filtro.periodo,fecha:fechaInput})"/></label>
</div></section>
<EstadoCarga :cargando="store.cargando" :error="store.error" @reintentar="load"/>
<template v-if="d"><TiemposRegistro :datos="d.tiemposRegistro||d.resumen?.tiemposRegistro"/>
<div><h2 class="text-xl sm:text-2xl font-bold">{{d.periodo?.etiqueta}}</h2><p class="muted">{{d.anterior?.etiqueta?'Comparación: '+d.anterior.etiqueta:''}}<span v-if="d.comparacion?.parcial"> · periodo parcial</span></p></div>
<p v-if="!Number(d.resumen?.pedidosPagados)" class="rounded-xl bg-blue-50 text-blue-900 p-3">Sin ventas en este periodo.</p>
<div class="grid gap-3 min-[380px]:grid-cols-2 xl:grid-cols-3">
<Indicador titulo="Ventas totales" :valor="monto(d.resumen?.ventasTotales)" comparar :variacion="d.comparacion?.ventas?.variacionPct" :texto="prevText"/>
<Indicador titulo="Pedidos pagados" :valor="numero(d.resumen?.pedidosPagados)" comparar :variacion="d.comparacion?.pedidos?.variacionPct" :texto="prevText"/>
<Indicador titulo="Ticket promedio" :valor="monto(d.resumen?.ticketPromedio)" comparar :variacion="d.comparacion?.ticketPromedio?.variacionPct" :texto="prevText"/>
<Indicador titulo="Ítems vendidos" :valor="numero(d.resumen?.itemsVendidos)" :texto="'Variación no proporcionada por la API'"/>
<Indicador v-if="filtro.periodo!=='dia'" titulo="Promedio por día" :valor="monto(d.resumen?.promedioPorDia)" texto="Variación no proporcionada por la API"/>
<Indicador titulo="Anulaciones" :valor="numero(d.resumen?.anulaciones?.cantidad)+' · '+monto(d.resumen?.anulaciones?.monto)" aviso texto="Variación no proporcionada por la API"/>
</div>
<section class="panel p-4 min-w-0"><div class="flex flex-wrap items-center justify-between gap-2 mb-4"><h2 class="font-bold text-lg">Evolución de ventas</h2><label v-if="hasComparison" class="flex items-center gap-2 text-sm no-print"><input v-model="comparar" type="checkbox" class="check"/>Comparar con periodo anterior</label></div><Grafico :tipo="filtro.periodo==='dia'?'line':'bar'" :labels="(d.serie||[]).map(s=>s.etiqueta)" :series="serie" :altura="310"/></section>
<section class="panel p-4"><h2 class="font-bold text-lg mb-3">Insights</h2><div class="grid gap-3 sm:grid-cols-3"><div><p class="muted">Hora pico</p><strong>{{textInsight(d.insights?.horaPico)}}</strong></div><div v-if="['semana','mes','personalizado'].includes(filtro.periodo)"><p class="muted">Día más fuerte</p><strong>{{textInsight(d.insights?.diaMasFuerte)}}</strong></div><div v-if="filtro.periodo==='anio'"><p class="muted">Mes más fuerte</p><strong>{{textInsight(d.insights?.mesMasFuerte)}}</strong></div></div></section>
<div class="grid gap-4 xl:grid-cols-2">
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Por método de pago</h2><PagoGrafico :filas="d.porMetodoPago"/></section>
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Por categoría</h2><Grafico horizontal :labels="(d.porCategoria||[]).map(x=>x.nombre)" :series="[{label:'Ventas',data:(d.porCategoria||[]).map(x=>x.monto)}]"/><div class="overflow-x-auto"><table class="report-table w-full text-sm"><thead><tr><th>Categoría</th><th>Cantidad</th><th>Monto</th><th>%</th></tr></thead><tbody><tr v-for="x in d.porCategoria" :key="x.categoriaId"><td>{{x.nombre}}</td><td>{{numero(x.cantidad)}}</td><td>{{monto(x.monto)}}</td><td>{{pct(x.porcentaje)}}</td></tr></tbody></table></div><p v-if="!d.porCategoria?.length" class="muted py-3">Sin ventas en este periodo.</p></section>
</div>
<section class="panel p-4 min-w-0"><div class="flex flex-wrap justify-between items-center gap-2 mb-3"><h2 class="font-bold text-lg">Productos · {{tab==='top'?'Más vendidos':'Menos vendidos'}}</h2><div class="flex flex-wrap gap-2 no-print"><button class="btn" :class="tab==='top'?'btn-primary':'btn-light'" @click="tab='top'">Más vendidos</button><button class="btn" :class="tab==='menos'?'btn-primary':'btn-light'" @click="tab='menos'">Menos vendidos</button><select v-model.number="limite" class="field w-auto" aria-label="Límite de productos"><option :value="10">10</option><option :value="20">20</option><option :value="50">50</option></select></div></div><div class="overflow-x-auto"><table class="report-table w-full text-sm"><thead><tr><th>Producto</th><th>Categoría</th><th>Cantidad</th><th>Monto</th><th>%</th></tr></thead><tbody><tr v-for="x in productos" :key="x.productoId"><td>{{x.nombre}}</td><td>{{x.categoria}}</td><td>{{numero(x.cantidad)}}</td><td>{{monto(x.monto)}}</td><td>{{pct(x.porcentaje)}}</td></tr></tbody></table></div><p v-if="!productos.length" class="muted py-3">Sin ventas en este periodo.</p></section>
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Por mozo</h2><div class="overflow-x-auto"><table class="report-table w-full text-sm"><thead><tr><th v-for="c in [{k:'nombre',n:'Mozo'},{k:'pedidos',n:'Pedidos'},{k:'ventas',n:'Ventas'},{k:'ticketPromedio',n:'Ticket promedio'}]" :key="c.k" :aria-sort="ordenMozo===c.k?(desc?'descending':'ascending'):'none'"><button class="text-left" @click="sortMozo(c.k)">{{c.n}} {{ordenMozo===c.k?(desc?'↓':'↑'):''}}</button></th></tr></thead><tbody><tr v-for="x in mozos" :key="x.mozoId"><td>{{x.nombre}}</td><td>{{numero(x.pedidos)}}</td><td>{{monto(x.ventas)}}</td><td>{{monto(x.ticketPromedio)}}</td></tr></tbody></table></div><p v-if="!mozos.length" class="muted py-3">Sin ventas en este periodo.</p></section>
</template>
<section class="panel p-4 min-w-0"><h2 class="font-bold text-lg mb-3">Pedidos del periodo</h2><EstadoCarga :cargando="store.cargandoPedidos" :error="store.errorPedidos" :vacio="!!store.pedidos&&!store.pedidos.data.length" @reintentar="loadPedidos"/><template v-if="store.pedidos?.data.length"><div class="overflow-x-auto"><table class="report-table w-full text-sm"><thead><tr><th>Código</th><th>Mesas</th><th>Mozo</th><th>Métodos</th><th>Ítems</th><th>Total</th><th>Hora de pago</th></tr></thead><tbody><tr v-for="p in store.pedidos.data" :key="p.id" class="cursor-pointer hover:bg-pearl" @click="router.push({name:'pedido-detalle',params:{id:p.id}})"><td><RouterLink :to="{name:'pedido-detalle',params:{id:p.id}}" class="font-bold text-ocean" @click.stop>{{p.codigo}}</RouterLink></td><td>{{mesasText(p.mesas)}}</td><td>{{mozoText(p.mozo)}}</td><td>{{metodosText(p.metodos)}}</td><td>{{itemsText(p.items)}}</td><td>{{monto(p.total)}}</td><td>{{fecha(p.pagadoEn)}}</td></tr></tbody></table></div><div class="flex flex-wrap justify-between items-center gap-2 mt-3 no-print"><button class="btn btn-light" :disabled="page<=1||store.cargandoPedidos" @click="page--;loadPedidos()">Anterior</button><span class="muted">{{page}} / {{pages}} · {{numero(store.pedidos.total)}} pedidos</span><button class="btn btn-light" :disabled="page>=pages||store.cargandoPedidos" @click="page++;loadPedidos()">Siguiente</button></div></template></section>
<section class="panel p-4 min-w-0"><button class="flex w-full justify-between items-center text-left font-bold text-lg" :aria-expanded="abierto" @click="abrirAn">Anulaciones <span class="no-print">{{abierto?'−':'+'}}</span></button><div v-if="abierto" class="space-y-3 mt-3"><EstadoCarga :cargando="store.cargandoAnulaciones" :error="store.errorAnulaciones" :vacio="!!store.anulaciones&&!store.anulaciones.data.length" texto="Sin anulaciones en este periodo" @reintentar="loadAn"/><template v-if="store.anulaciones"><p class="rounded-xl bg-amber-50 text-amber-900 p-3">{{numero(store.anulaciones.resumen?.cantidad)}} anulaciones · monto perdido {{monto(store.anulaciones.resumen?.monto)}}</p><div class="flex flex-wrap gap-2"><span v-for="(m,i) in store.anulaciones.resumen?.porMotivo||[]" :key="i" class="tag bg-slate-100">{{m.motivo}}: {{numero(m.cantidad)}}</span></div><div class="overflow-x-auto"><table class="report-table w-full text-sm"><thead><tr><th>Código</th><th>Mozo</th><th>Motivo</th><th>Monto</th><th>Fecha</th></tr></thead><tbody><tr v-for="p in store.anulaciones.data" :key="p.id"><td>{{p.codigo}}</td><td>{{mozoText(p.mozo)}}</td><td>{{p.motivo}}</td><td>{{monto(p.monto)}}</td><td>{{fecha(p.anuladoEn)}}</td></tr></tbody></table></div><div class="flex flex-wrap justify-between items-center gap-2 no-print"><button class="btn btn-light" :disabled="pageAn<=1||store.cargandoAnulaciones" @click="pageAn--;loadAn()">Anterior</button><span class="muted">{{pageAn}} / {{pagesAn}}</span><button class="btn btn-light" :disabled="pageAn>=pagesAn||store.cargandoAnulaciones" @click="pageAn++;loadAn()">Siguiente</button></div></template></div></section>
<p class="muted">Los importes provienen del backend. La impresión contiene las páginas de detalle visibles; exporta para obtener el archivo del periodo.</p>
</div></template>
