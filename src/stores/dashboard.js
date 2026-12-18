import {defineStore} from 'pinia'
import {ref} from 'vue'
import {reportesApi} from '../services/reportes'
import {errorMessage} from '../services/api'
export const useDashboardStore=defineStore('dashboard',()=>{
 const datos=ref(null),cargando=ref(false),error=ref(''),actualizado=ref(null)
 let ctrl=null
 function cancelar(){ctrl?.abort();ctrl=null;cargando.value=false}
 async function cargar(){
  cancelar();const c=new AbortController();ctrl=c;cargando.value=true;error.value=''
  try{const d=await reportesApi.dashboard(c.signal);if(ctrl===c&&!c.signal.aborted){datos.value=d;actualizado.value=Date.now()}}
  catch(e){if(ctrl===c&&!c.signal.aborted)error.value=errorMessage(e)}
  finally{if(ctrl===c){ctrl=null;cargando.value=false}}
 }
 function limpiar(){cancelar();datos.value=null;actualizado.value=null;error.value=''}
 return {datos,cargando,error,actualizado,cargar,cancelar,limpiar}
})
