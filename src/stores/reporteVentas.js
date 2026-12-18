import {defineStore} from 'pinia'
import {ref} from 'vue'
import {reportesApi} from '../services/reportes'
import {errorMessage} from '../services/api'
import {normalizar} from '../utils/periodos'
export const useReporteVentasStore=defineStore('reporteVentas',()=>{
 const periodo=ref('dia'),fecha=ref(''),filtros=ref(normalizar()),datos=ref(null),cargando=ref(false),error=ref('')
 const pedidos=ref(null),anulaciones=ref(null),cargandoPedidos=ref(false),cargandoAnulaciones=ref(false),errorPedidos=ref(''),errorAnulaciones=ref('')
 const controllers={}
 function abort(k){controllers[k]?.abort();delete controllers[k]}
 function cancelar(){Object.keys(controllers).forEach(abort);cargando.value=cargandoPedidos.value=cargandoAnulaciones.value=false}
 async function cargarParte(k,fn,output,busy,err){
  abort(k);const c=new AbortController();controllers[k]=c;busy.value=true;err.value='';output.value=null
  try{const d=await fn(c.signal);if(controllers[k]===c&&!c.signal.aborted)output.value=d}
  catch(e){if(controllers[k]===c&&!c.signal.aborted)err.value=errorMessage(e)}
  finally{if(controllers[k]===c){delete controllers[k];busy.value=false}}
 }
 function cargar(p=filtros.value,limite=10){filtros.value={...p};periodo.value=p.periodo;fecha.value=p.fecha||'';return cargarParte('ventas',s=>reportesApi.ventas({...p,limite},s),datos,cargando,error)}
 function cargarPedidos(page=1,limit=20,orden){return cargarParte('pedidos',s=>reportesApi.pedidos({...filtros.value,page,limit,...(orden?{orden}:{})},s),pedidos,cargandoPedidos,errorPedidos)}
 function cargarAnulaciones(page=1,limit=20){return cargarParte('anulaciones',s=>reportesApi.anulaciones({...filtros.value,page,limit},s),anulaciones,cargandoAnulaciones,errorAnulaciones)}
 function limpiar(){cancelar();datos.value=pedidos.value=anulaciones.value=null;error.value=errorPedidos.value=errorAnulaciones.value=''}
 return {periodo,fecha,filtros,datos,cargando,error,pedidos,anulaciones,cargandoPedidos,cargandoAnulaciones,errorPedidos,errorAnulaciones,cargar,cargarPedidos,cargarAnulaciones,cancelar,limpiar}
})
