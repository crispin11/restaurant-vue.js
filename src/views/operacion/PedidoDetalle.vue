<script setup>
import TiempoPedido from '../../components/operacion/TiempoPedido.vue'
import ImprimirCuenta from '../../components/operacion/ImprimirCuenta.vue'

import {ref,computed,onMounted,onBeforeUnmount} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {useAuthStore} from '../../stores/auth'
import {usePedidoActualStore} from '../../stores/pedidoActual'
import {useMesasStore} from '../../stores/mesas'
import {pendiente,fallido,consultarHasta} from '../../utils/impresion'
import {pedidosApi,impresionApi} from '../../services/operacion'
import {soles,fecha,activo,colorEstado,cuentas,useOperacion} from '../../utils/operacion'
import Avisos from '../../components/operacion/Avisos.vue'
import Modal from '../../components/carta/Modal.vue'
import Confirmar from '../../components/operacion/Confirmar.vue'
const route=useRoute(),router=useRouter(),auth=useAuthStore(),store=usePedidoActualStore(),mesas=useMesasStore()
const id=Number(route.params.id),p=computed(()=>store.data?.id===id?store.data:null),ready=ref(false),confirmar=ref(null),unir=ref(false),seleccion=ref([])
const {busy,error,notice,warning,run,impresion}=useOperacion()
const saldo=computed(()=>cuentas(p.value).reduce((s,c)=>s+c.saldo,0))
const libres=computed(()=>mesas.data.filter(m=>m.activa&&m.estado==='LIBRE'))
const polling=ref(false),pollExpired=ref(false),retrying=ref(null),toast=ref("")
let toastTimer
function showToast(msg){toast.value=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.value="",4500)}
let controller=null,alive=true
function stopPoll(){controller?.abort();controller=null;polling.value=false}
function startPoll(force=false){
 stopPoll();pollExpired.value=false
 if(!alive||(!force&&!p.value?.impresiones?.some(pendiente)))return
 const c=new AbortController();controller=c;polling.value=true
 consultarHasta(signal=>store.refrescarImpresiones(id,signal),d=>!d.impresiones?.some(pendiente),{interval:2000,max:30000,signal:c.signal})
 .then(r=>{if(alive&&controller===c&&!r)pollExpired.value=true})
 .catch(()=>{if(alive&&controller===c)pollExpired.value=true})
 .finally(()=>{if(controller===c){controller=null;polling.value=false}})
}
async function load(){stopPoll();await store.load(id);ready.value=true;startPoll()}
onMounted(async()=>{await run(load);if(!alive)return;if(route.query.resultado){notice.value=String(route.query.resultado);showToast(notice.value)}if(route.query.aviso)warning.value=String(route.query.aviso);if(route.query.resultado||route.query.aviso)router.replace({query:{}})})
onBeforeUnmount(()=>{alive=false;stopPoll();clearTimeout(toastTimer)})
async function action(fn,msg){stopPoll();try{return await run(async()=>{let r;try{r=await fn()}catch(e){if(e.response?.status===409||!e.response){await Promise.allSettled([store.load(id),mesas.load()])}throw e}if(r.pedido)store.set(r.pedido);else if(r.id===id)store.set(r);impresion(r,msg,!!r.impresion?.trabajoIds?.length||r.impresion?.encolada===true);if(msg==="Pedido enviado a cocina")showToast(msg);confirmar.value=null;unir.value=false;await Promise.allSettled([store.load(id),mesas.load()])})}finally{startPoll()}}
async function retry(t){stopPoll();retrying.value=t.id;let success=false;try{success=await run(async()=>{await impresionApi.reintentar(t.id);notice.value='Reintento encolado.';await store.load(id)})}finally{retrying.value=null;startPoll(success)}}
function ask(tipo,mesa){const configs={reimprimir:{title:'Reimprimir comanda',text:'Los productos enviados anteriormente podrían volver a aparecer en cocina como reimpresión.'},anular:{title:'Anular pedido',text:`${p.value.codigo} · ${soles(p.value.total)}. Se liberarán las mesas.`,motivo:true},separar:{title:'Separar mesa',text:`¿Retirar la mesa ${mesa?.nombre} del pedido? No se quitarán productos.`}};confirmar.value={tipo,mesa,...configs[tipo]}}
function doConfirm(motivo){const c=confirmar.value;if(c.tipo==='reimprimir')return action(()=>pedidosApi.reimprimir(id),'Solicitud de impresión procesada.');if(c.tipo==='anular')return action(()=>pedidosApi.anular(id,motivo),'Pedido anulado.');return action(()=>pedidosApi.separar(id,c.mesa.id),'Mesa separada.')}
async function openUnir(){if(await run(()=>mesas.load())){seleccion.value=[];unir.value=true}}
function toggle(id){seleccion.value=seleccion.value.includes(id)?seleccion.value.filter(x=>x!==id):[...seleccion.value,id]}
</script>
<template><div class="space-y-4"><div v-if="toast" role="status" class="fixed bottom-4 right-4 z-40 max-w-[calc(100%-2rem)] rounded-xl bg-green-800 text-white px-5 py-4 shadow-lg">{{toast}}</div><div class="flex flex-wrap items-center justify-between gap-2"><div><h1 class="heading">{{ready&&p?p.codigo:'Detalle del pedido'}}</h1><p v-if="ready&&p" class="muted">{{p.mozo?.nombre}} · {{fecha(p.createdAt)}}</p></div><div class="flex gap-2"><RouterLink to="/mesas" class="btn btn-light">Mesas</RouterLink><button class="btn btn-light" :disabled="busy" @click="run(load)">Actualizar</button></div></div><Avisos :error="error" :notice="notice" :warning="warning" :loading="busy&&!ready"/>
<template v-if="ready&&p"><section class="panel p-4"><TiempoPedido :pedido="p"/><p class="muted">Creación: {{fecha(p.creadoEn||p.createdAt)}} · Cocina: {{fecha(p.enviadoACocinaEn||p.enviadoAt)}} · Pago: {{fecha(p.pagadoEn||p.pagadoAt)}}</p></section><ImprimirCuenta :pedido="p" @actualizado="load"/><div class="grid gap-3 md:grid-cols-3"><div class="panel p-4"><p class="muted">Estado</p><span class="tag mt-2" :class="colorEstado(p.estado)">{{p.estado}}</span></div><div class="panel p-4"><p class="muted">Total oficial</p><strong class="text-2xl">{{soles(p.total)}}</strong></div><div class="panel p-4"><p class="muted">Saldo pendiente</p><strong class="text-2xl">{{soles(saldo)}}</strong></div></div>
<div class="panel p-4 space-y-3"><div class="flex justify-between items-center"><h2 class="font-bold text-lg">Mesas</h2><button v-if="activo(p)" class="btn btn-light" :disabled="busy" @click="openUnir">+ Unir mesas</button></div><div class="flex flex-wrap gap-2"><span v-for="m in p.mesas" :key="m.id" class="bg-pearl rounded-xl p-3 font-semibold">Mesa {{m.nombre}} <button v-if="activo(p)&&p.mesas.length>1" class="action danger" :disabled="busy" @click="ask('separar',m)">Separar</button></span></div></div>
<div class="panel p-4 space-y-3"><div class="flex flex-wrap justify-between gap-2 items-center"><h2 class="font-bold text-lg">Productos</h2><RouterLink v-if="activo(p)" :to="{name:'pedido-editar',params:{id}}" class="btn btn-primary min-h-12" :class="busy?'pointer-events-none opacity-50':''">Editar / Agregar</RouterLink></div><div v-for="i in p.items" :key="i.id" class="border-t border-slate-100 pt-3 flex justify-between gap-3"><div><strong>{{i.cantidad}} × {{i.nombre}}</strong><p class="muted">{{soles(i.precio)}} · Cuenta {{i.cuentaNumero}}</p><span v-for="e in i.etiquetas||[]" :key="e.id" class="tag bg-pearl mr-1">{{e.nombre}}</span><p v-if="i.nota" class="text-sm italic">{{i.nota}}</p><span class="tag mt-1" :class="i.enviado?'bg-green-100 text-green-900':'bg-amber-100 text-amber-900'">{{i.enviado?'Enviado':'Impresión pendiente o parcial'}}</span></div><strong>{{soles(i.precio*i.cantidad)}}</strong></div><p v-if="p.notaGeneral" class="rounded-xl bg-pearl p-3">Nota: {{p.notaGeneral}}</p><p class="muted">Enviado: {{fecha(p.enviadoAt)}}</p></div>
<section class="panel p-4 space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><h2 class="font-bold text-lg">Impresión de comandas</h2><span v-if="polling" class="muted" role="status">Consultando trabajos…</span><button v-if="pollExpired" class="btn btn-light" :disabled="busy" @click="run(load)">Actualizar estado</button></div>
<p v-if="pollExpired" class="muted">La consulta automática terminó. Los trabajos pueden continuar en cola; actualiza para consultar nuevamente.</p>
<p v-if="!p.impresiones?.length" class="muted">No hay trabajos de impresión registrados.</p>
<div v-for="t in p.impresiones" :key="t.id" class="flex flex-wrap items-center justify-between gap-2 border-t pt-3"><div><strong>{{t.tipo}} · #{{t.id}}</strong><p v-if="pendiente(t)" class="text-amber-800">Imprimiendo...</p><p v-else-if="t.estado==='IMPRESO'" class="text-green-800">Impreso ✓</p><p v-else-if="fallido(t)" class="text-red-800">Error: {{t.error|| (t.estado==='EXPIRADO'?'Trabajo expirado':'No se pudo imprimir')}}</p><p v-else class="muted">{{t.estado}}</p></div><button v-if="fallido(t)" class="btn btn-light min-h-12" :disabled="busy||retrying!==null" @click="retry(t)">{{retrying===t.id?'Reintentando…':'Reintentar'}}</button></div></section>
<div class="panel p-4 space-y-2"><h2 class="font-bold text-lg">Pagos</h2><p v-if="!p.pagos?.length" class="muted">Aún no hay pagos.</p><div v-for="x in p.pagos" :key="x.id" class="flex flex-wrap justify-between border-t pt-2 gap-2"><span>Cuenta {{x.cuentaNumero}} · {{x.metodo}} · {{fecha(x.fecha)}}</span><strong>{{soles(x.monto)}}</strong></div><p v-if="p.motivoAnulacion" class="text-red-700">Motivo: {{p.motivoAnulacion}}</p></div>
<div v-if="activo(p)" class="panel p-4 flex flex-wrap gap-2"><button v-if="p.estado==='PENDIENTE'" class="btn btn-primary min-h-12" :disabled="busy" @click="action(()=>pedidosApi.enviar(id),'Pedido enviado a cocina')">Confirmar pedido</button><button v-if="p.estado==='ENVIADO'" class="btn btn-light min-h-12" :disabled="busy" @click="ask('reimprimir')">Reimprimir comanda</button><RouterLink v-if="p.estado==='ENVIADO'||!p.pagos?.length" :to="{name:'pedido-cobrar',params:{id}}" class="btn btn-primary min-h-12" :class="busy?'pointer-events-none opacity-50':''">{{p.estado==='ENVIADO'?'Dividir / Cobrar':'Dividir cuenta'}}</RouterLink><button v-if="auth.user.role==='ADMIN'&&!p.pagos?.length" class="btn bg-red-100 text-red-900 min-h-12" :disabled="busy" @click="ask('anular')">Anular pedido</button></div></template>
<Confirmar v-if="confirmar" :title="confirmar.title" :text="confirmar.text" :motivo="confirmar.motivo" :busy="busy" :error="error" @close="confirmar=null" @confirm="doConfirm"/>
<Modal v-if="unir" title="Unir mesas libres" :busy="busy" @close="unir=false"><div class="space-y-3"><Avisos :error="error"/><div class="grid grid-cols-2 sm:grid-cols-3 gap-2"><button v-for="m in libres" :key="m.id" class="btn min-h-14" :class="seleccion.includes(m.id)?'btn-primary':'btn-light'" :disabled="busy" @click="toggle(m.id)">{{m.nombre}}</button></div><p v-if="!libres.length" class="muted">No hay mesas libres.</p><button class="btn btn-primary w-full" :disabled="busy||!seleccion.length" @click="action(()=>pedidosApi.unir(id,seleccion),'Mesas unidas.')">Confirmar unión</button></div></Modal>
</div></template>
