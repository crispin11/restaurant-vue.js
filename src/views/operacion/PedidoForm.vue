<script setup>
import {useCronometro,formatoTiempo} from '../../composables/useCronometro'
import Observaciones from '../../components/operacion/Observaciones.vue'

import {ref,computed,onMounted,watch} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave} from 'vue-router'
import {useAuthStore} from '../../stores/auth'
import {useMesasStore} from '../../stores/mesas'
import {useProductosStore} from '../../stores/productos'
import {usePedidoActualStore} from '../../stores/pedidoActual'
import {resultadoImpresion} from '../../utils/impresion'
import {pedidosApi} from '../../services/operacion'
import {soles,cents,activo,useOperacion} from '../../utils/operacion'
import Modal from '../../components/carta/Modal.vue'
import Avisos from '../../components/operacion/Avisos.vue'
import Confirmar from '../../components/operacion/Confirmar.vue'
const route=useRoute(),router=useRouter(),auth=useAuthStore(),mesas=useMesasStore(),catalogo=useProductosStore(),actual=usePedidoActualStore()
const editando=Boolean(route.params.id),original=ref(null),ids=ref([]),carrito=ref([]),nota=ref(''),q=ref(''),cat=ref(null),elegir=ref(null),precioManual=ref(''),ready=ref(false),uncertain=ref(false)
const {busy,error,notice,warning,run}=useOperacion()
const confirmarCambios=ref(false)
const registro=ref(null), iniciando=ref(false), registroError=ref('')
const storageKey=`marazul:registro:${auth.user?.id??auth.user?.email}`
const segundos=useCronometro(registro)
const coincidencias=ref([]), consultado=ref(false)
async function consultarRegistro(){await run(async()=>{const encontrados=[];let page=1;while(true){const r=await pedidosApi.list({page,limit:100});const rows=r.data||[];encontrados.push(...rows.filter(p=>p.inicioRegistroEn&&Date.parse(p.inicioRegistroEn)===Date.parse(registro.value.inicioRegistroEn)&&p.mesas?.some(m=>ids.value.includes(m.id))));if(!rows.length||page*100>=r.total||rows.length<100)break;page++}coincidencias.value=encontrados;consultado.value=true})}
async function recuperarPedido(p){if(!confirm(`¿Confirmas que ${p.codigo} corresponde al pedido registrado?`))return;completado=true;finalizar();await router.replace({name:"pedido-detalle",params:{id:p.id}})}
function persistir(){if(!editando&&registro.value)sessionStorage.setItem(storageKey,JSON.stringify({registro:registro.value,ids:ids.value,carrito:carrito.value,nota:nota.value,uncertain:uncertain.value}))}
watch([registro,ids,carrito,nota,uncertain],persistir,{deep:true,flush:'sync'})
async function iniciar(){if(editando||registro.value||iniciando.value)return;iniciando.value=true;registroError.value='';try{const r=await pedidosApi.iniciarRegistro();if(!r.registroId||!Number.isFinite(Date.parse(r.inicioRegistroEn))||!Number.isFinite(Date.parse(r.ahoraServidor)))throw new Error('Respuesta de registro inválida.');registro.value={...r,recibidoEn:Date.now()}}catch(e){registroError.value='No se pudo iniciar el registro. Intenta nuevamente.'}finally{iniciando.value=false}}
function restaurar(){if(editando)return;const raw=sessionStorage.getItem(storageKey);if(!raw)return;try{const d=JSON.parse(raw);ids.value=d.ids||[];carrito.value=d.carrito||[];nota.value=d.nota||'';uncertain.value=!!d.uncertain;key=Math.max(0,...carrito.value.map(i=>i.key||0));registro.value=d.registro}catch{registroError.value='No se pudo recuperar el registro anterior.'}}
function finalizar(){registro.value=null;sessionStorage.removeItem(storageKey)}
let completado=false
onBeforeRouteLeave(async()=>{if(editando||completado)return true;if(busy.value||iniciando.value)return false;if(uncertain.value){return confirm('El resultado del envío es incierto. ¿Salir para consultar los pedidos? Se conservará la sesión.')}if(!registro.value)return true;if(!confirm('¿Cancelar el registro de este pedido?'))return false;try{await pedidosApi.cancelarRegistro(registro.value.registroId);finalizar();return true}catch{registroError.value='No se pudo cancelar el registro. Intenta nuevamente.';return false}})

const panelMovil=ref('carta')
const unidades=computed(()=>carrito.value.reduce((s,i)=>s+i.cantidad,0))
function cambiarPanel(p){panelMovil.value=p;requestAnimationFrame(()=>document.getElementById('pedido-paneles')?.scrollIntoView({block:'start'}))}
let key=0
const etiquetas=i=>catalogo.data.flatMap(c=>c.productos).find(p=>p.id===i.productoId)?.etiquetasDisponibles||[]
function solicitarGuardar(enviar){if(editando&&original.value?.estado==='ENVIADO'&&original.value.items.some(old=>carrito.value.find(i=>i.id===old.id)?.cantidad<old.cantidad)){confirmarCambios.value=true;return}save(enviar)}
const productos=computed(()=>catalogo.data.filter(c=>cat.value==null||cat.value===c.id).flatMap(c=>c.productos).filter(p=>p.nombre.toLowerCase().includes(q.value.toLowerCase().trim())))
const total=computed(()=>carrito.value.reduce((s,i)=>s+cents(i.precio)*i.cantidad,0)/100)
const mesaNombre=computed(()=>editando?original.value?.mesas?.map(m=>m.nombre).join(' + '):mesas.data.filter(m=>ids.value.includes(m.id)).map(m=>m.nombre).join(' + '))
const libres=computed(()=>mesas.data.filter(m=>m.activa&&m.estado==='LIBRE'))
const locked=i=>!!original.value?.pagos?.some(p=>p.cuentaNumero===i.cuentaNumero)&&!!i.id
onMounted(()=>run(async()=>{restaurar();if(!editando&&!registro.value)await iniciar();await Promise.all([mesas.load(),catalogo.load()]);if(editando){const p=await actual.load(route.params.id);original.value=p;if(!activo(p)){await router.replace({name:'pedido-detalle',params:{id:p.id}});return}carrito.value=p.items.map(i=>({...i,etiquetaIds:i.etiquetaIds||i.etiquetas?.map(e=>e.id)||[],key:++key}));nota.value=p.notaGeneral||''}else if(!ids.value.length){ids.value=String(route.query.mesas||'').split(',').map(Number).filter(x=>libres.value.some(m=>m.id===x));ids.value=[...new Set(ids.value)]}ready.value=true}))
function toggle(id){ids.value=ids.value.includes(id)?ids.value.filter(x=>x!==id):[...ids.value,id]}
function add(p,pres=null,manual=null){
 const precio=pres?.precio??manual??p.precio
 if(precio==null){error.value='Solicita al administrador configurar el precio de este producto.';return}
 carrito.value.push({key:++key,productoId:p.id,presentacionId:pres?.id??null,nombre:p.nombre+(pres?' · '+pres.nombre:''),precio:Number(precio),cantidad:1,nota:'',etiquetaIds:[],...(manual!=null?{precioUnitario:manual}:{})});elegir.value=null
}
function select(p){error.value='';if(p.tipoPrecio==='POR_PRESENTACION'||(p.tipoPrecio==='VARIABLE'&&auth.user.role==='ADMIN')){elegir.value=p;precioManual.value=p.precio??''}else add(p)}
function manual(){const n=Number(precioManual.value);if(precioManual.value===''||!Number.isFinite(n)||n<0||Math.abs(n*100-Math.round(n*100))>1e-6){error.value='Ingresa un precio válido.';return}add(elegir.value,null,n)}
function payload(i){return {productoId:i.productoId,cantidad:i.cantidad,...(i.etiquetaIds?.length?{etiquetaIds:i.etiquetaIds}:{}),...(i.nota?.trim()?{nota:i.nota.trim()}:{}),...(i.presentacionId!=null?{presentacionId:i.presentacionId}:{}),...(i.precioUnitario!=null?{precioUnitario:i.precioUnitario}:{})}}
function change(i,n){if(locked(i))return;i.cantidad=Math.min(999,Math.max(0,i.cantidad+n))}
async function save(enviar){
 confirmarCambios.value=false
 if(!ready.value||uncertain.value||busy.value||(!editando&&!registro.value))return
 const items=carrito.value.filter(i=>i.cantidad>0)
 if(!items.length||(!editando&&!ids.value.length)){panelMovil.value='pedido';error.value='Selecciona mesas y al menos un producto.';return}
 await run(async()=>{
  let r,envioDiferido=false
  try{
   if(!editando){uncertain.value=true;r=await pedidosApi.create({registroId:registro.value.registroId,mesaIds:ids.value,items:items.map(payload),...(nota.value.trim()?{notaGeneral:nota.value.trim()}:{}),enviarACocina:enviar});completado=true;finalizar();uncertain.value=false}
   else{
    const agregar=items.filter(i=>!i.id).map(payload),modificar=[],quitar=[]
    for(const old of original.value.items){const i=carrito.value.find(x=>x.id===old.id);if(!i||!i.cantidad){if(original.value.estado==='ENVIADO'&&!i?.motivo?.trim())throw new Error('Indica el motivo de retirar '+old.nombre);quitar.push({itemId:old.id,...(i?.motivo?.trim()?{motivo:i.motivo.trim()}:{})})}
    else {const delta={itemId:i.id};if(JSON.stringify(i.etiquetaIds||[])!==JSON.stringify(old.etiquetaIds||old.etiquetas?.map(e=>e.id)||[]))delta.etiquetaIds=i.etiquetaIds;if(i.cantidad!==old.cantidad)delta.cantidad=i.cantidad;if((i.nota||'')!==(old.nota||''))delta.nota=i.nota||'';if(i.cantidad<old.cantidad&&original.value.estado==='ENVIADO'){if(!i.motivo?.trim())throw new Error('Indica el motivo de reducir '+old.nombre);delta.motivo=i.motivo.trim()}if(Object.keys(delta).length>1)modificar.push(delta)}}
    const b={...(agregar.length?{agregar}:{}),...(modificar.length?{modificar}:{}),...(quitar.length?{quitar}:{})};r=Object.keys(b).length?await pedidosApi.items(original.value.id,b):{pedido:original.value}
    if(original.value.estado==='PENDIENTE'&&enviar){
     // Guardar cambios del borrador y confirmarlo con el endpoint existente, sin recrearlo.
     actual.set(r.pedido)
     try{r=await pedidosApi.enviar(original.value.id);envioDiferido=true}
     catch(e){carrito.value=[];await router.replace({name:'pedido-detalle',params:{id:original.value.id},query:{resultado:'Cambios del borrador guardados.',aviso:'No se pudo confirmar el envío. Comprueba el estado del pedido antes de intentarlo nuevamente.'}});return}
    }
   }
  }catch(e){if(!editando&&e.response&&[400,401,403,422].includes(e.response.status))uncertain.value=false;else if(!e.response&&e.config)uncertain.value=true;if(e.response?.status===409)await mesas.load().catch(()=>{});throw e}
  actual.set(r.pedido);const msg=envioDiferido?'Pedido enviado a cocina':editando?'Cambios guardados.':enviar?'Pedido enviado a cocina':'Borrador guardado.'
  const resultado=resultadoImpresion(r,msg,editando?envioDiferido||original.value.estado==='ENVIADO':enviar)
  carrito.value=[];await router.replace({name:'pedido-detalle',params:{id:r.pedido.id},query:{resultado:resultado.notice+(!editando&&r.pedido.tiempoRegistroSegundos!=null?` · Registro: ${formatoTiempo(r.pedido.tiempoRegistroSegundos)}`:""),...(resultado.warning?{aviso:resultado.warning}:{})}})
 })
}
</script>
<template><div class="order-form space-y-4">
<div class="flex justify-between items-center gap-3 flex-wrap"><div><h1 class="heading">{{editando?'Editar pedido':'Nuevo pedido'}}</h1><p class="muted">{{mesaNombre||'Selecciona una mesa'}} · {{auth.user?.name}}</p></div><RouterLink :to="editando?'/pedidos/'+route.params.id:'/mesas'" class="btn btn-light">Volver</RouterLink></div>
<div v-if="!editando" class="panel p-3"><strong>Tiempo de registro: {{formatoTiempo(segundos)}}</strong><p v-if="iniciando">Iniciando registro…</p><p v-if="registroError" role="alert">{{registroError}}</p><button v-if="!registro&&!iniciando" class="btn btn-light" @click="iniciar">Reintentar inicio</button></div>
<Avisos :error="error" :notice="notice" :warning="warning" :loading="busy&&!ready"/>
<div v-if="uncertain" class="rounded-xl bg-amber-100 p-4">No vuelvas a enviar hasta comprobar el historial de pedidos. <button v-if="registro" class="btn btn-light" :disabled="busy" @click="consultarRegistro">Buscar pedido registrado</button> <RouterLink to="/pedidos" class="underline font-bold">Consultar historial</RouterLink><div v-if="consultado"><p v-if="!coincidencias.length">No se encontró una coincidencia. El envío sigue bloqueado: confirma el resultado con el administrador antes de repetirlo.</p><button v-for="p in coincidencias" :key="p.id" class="btn btn-light" @click="recuperarPedido(p)">Confirmar pedido {{p.codigo}}</button></div></div>
<div v-if="ready&&!editando" class="panel p-3"><p class="label">Mesas libres</p><div class="flex gap-2 flex-wrap"><button v-for="m in libres" :key="m.id" :class="ids.includes(m.id)?'btn-primary':'btn-light'" class="btn min-h-12" :disabled="busy" @click="toggle(m.id)">{{m.nombre}}</button></div></div>
<div v-if="ready" id="pedido-paneles" class="scroll-mt-36 flex gap-2 lg:hidden"><button class="btn flex-1 min-h-12" :aria-pressed="panelMovil==='carta'" :class="panelMovil==='carta'?'btn-primary':'btn-light'" @click="cambiarPanel('carta')">Carta</button><button class="btn flex-1 min-h-12" :aria-pressed="panelMovil==='pedido'" :class="panelMovil==='pedido'?'btn-primary':'btn-light'" @click="cambiarPanel('pedido')">Pedido · {{unidades}}</button></div>
<div v-if="ready" class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.85fr)] items-start">
<section class="min-w-0 space-y-3" :class="panelMovil==='carta'?'':'hidden lg:block'"><input v-model="q" class="field min-h-12" placeholder="Buscar plato o bebida…" aria-label="Buscar productos"/><div class="flex gap-2 overflow-x-auto pb-2"><button class="btn whitespace-nowrap min-h-12" :class="cat==null?'btn-primary':'btn-light'" @click="cat=null">Todos</button><button v-for="c in catalogo.data" :key="c.id" class="btn whitespace-nowrap min-h-12" :class="cat===c.id?'btn-primary':'btn-light'" @click="cat=c.id">{{c.nombre}}</button></div><div class="grid grid-cols-2 xl:grid-cols-3 gap-2"><button v-for="p in productos" :key="p.id" :disabled="busy||uncertain" class="panel min-w-0 min-h-24 p-3 text-left hover:border-ocean active:bg-ocean/10 flex flex-col justify-between gap-2" @click="select(p)"><strong class="break-words">{{p.nombre}}</strong><span class="flex flex-wrap justify-between gap-1 text-ocean font-bold text-sm sm:text-base"><span>{{p.tipoPrecio==='POR_PRESENTACION'?'Elegir tamaño':p.tipoPrecio==='VARIABLE'&&p.precio==null?'Precio variable':soles(p.precio)}}</span><span class="text-xl">+</span></span></button></div><p v-if="!productos.length" class="panel p-6 muted">Sin productos disponibles.</p></section>
<section class="panel min-w-0 p-3 sm:p-4 space-y-3 lg:sticky lg:top-22" :class="panelMovil==='pedido'?'':'hidden lg:block'"><h2 class="text-xl font-bold">Pedido actual</h2><p v-if="!carrito.length" class="muted">Agrega productos de la carta.</p>
<div v-for="i in carrito" :key="i.key" class="border-b border-slate-100 pb-3 space-y-2"><div class="flex justify-between gap-2"><div><strong>{{i.nombre}}</strong><p class="muted">{{soles(i.precio)}} · {{i.id?(i.enviado?'Enviado':'Envío pendiente o parcial'):'Nuevo'}}{{locked(i)?' · Cuenta con pagos':''}}</p></div><strong>{{soles(i.precio*i.cantidad)}}</strong></div><div class="flex flex-wrap items-center gap-2"><button class="btn btn-light min-h-12 min-w-12" :disabled="busy||locked(i)" @click="change(i,-1)">−</button><strong class="px-2">{{i.cantidad}}</strong><button class="btn btn-light min-h-12 min-w-12" :disabled="busy||locked(i)||i.cantidad>=999" @click="change(i,1)">+</button><button class="action danger ml-auto" :disabled="busy||locked(i)" @click="i.cantidad=0">Quitar</button></div><Observaciones :item="i" :etiquetas="etiquetas(i)" :disabled="busy||locked(i)"/><label v-if="i.id&&original?.estado==='ENVIADO'&&i.cantidad<original.items.find(x=>x.id===i.id)?.cantidad" class="label text-red-700">Motivo de reducción o retiro<input v-model="i.motivo" class="field" required :disabled="busy"/></label></div>
<label class="label">Nota general<textarea v-model="nota" class="field" rows="2" :disabled="busy||editando"/></label><p v-if="editando" class="muted">La API actual no permite modificar la nota general.</p><div class="flex justify-between border-t pt-3 items-center"><span>Total estimado</span><strong class="text-2xl">{{soles(total)}}</strong></div><button class="btn btn-primary w-full min-h-14" :disabled="busy||uncertain||(!editando&&!registro)||!carrito.some(i=>i.cantidad>0)||(!editando&&!ids.length)" @click="solicitarGuardar(true)">{{busy?'Procesando…':editando?(original?.estado==='ENVIADO'?'Guardar y enviar cambios':'Confirmar pedido'):'Confirmar pedido'}}</button><button v-if="!editando||original?.estado==='PENDIENTE'" class="btn btn-light w-full min-h-12" :disabled="busy||uncertain||(!editando&&!registro)||(!editando&&!ids.length)||!carrito.some(i=>i.cantidad>0)" @click="save(false)">Guardar sin enviar</button></section></div>
<div v-if="ready&&panelMovil==='carta'" class="mobile-cart-summary fixed inset-x-0 z-20 lg:hidden border-t bg-white px-3 py-2 shadow-lg"><button class="btn btn-primary flex w-full justify-between items-center gap-2 min-h-12" @click="cambiarPanel('pedido')"><span>Ver pedido · {{unidades}}</span><strong>{{soles(total)}}</strong></button></div>
<Modal v-if="elegir" :title="elegir.nombre" @close="elegir=null"><div v-if="elegir.tipoPrecio==='POR_PRESENTACION'" class="space-y-2"><button v-for="p in elegir.presentaciones" :key="p.id" class="btn btn-light w-full min-h-14 flex justify-between" @click="add(elegir,p)">{{p.nombre}} <strong>{{soles(p.precio)}}</strong></button></div><form v-else class="space-y-3" @submit.prevent="manual"><label class="label">Precio autorizado (S/)<input v-model="precioManual" type="number" min="0" step=".01" required class="field"/></label><div v-if="!editando" class="panel p-3"><strong>Tiempo de registro: {{formatoTiempo(segundos)}}</strong><p v-if="iniciando">Iniciando registro…</p><p v-if="registroError" role="alert">{{registroError}}</p><button v-if="!registro&&!iniciando" class="btn btn-light" @click="iniciar">Reintentar inicio</button></div>
<Avisos :error="error"/><button class="btn btn-primary w-full">Agregar</button></form></Modal>
<Confirmar v-if="confirmarCambios" title="Confirmar reducción o retiro" text="Los productos enviados pueden generar una comanda de anulación. Verifica los motivos de cada cambio." :busy="busy" @close="confirmarCambios=false" @confirm="save(true)"/></div></template>
