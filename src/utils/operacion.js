import {ref} from 'vue'
export {soles,fecha} from './formato'
import {resultadoImpresion} from './impresion'
import {errorMessage} from '../services/api'
export const cents=v=>Math.round(Number(v)*100)
export const activo=p=>['PENDIENTE','ENVIADO'].includes(p?.estado)
export const estados=['PENDIENTE','ENVIADO','PAGADO','ANULADO']
export const colorEstado=s=>({PENDIENTE:'bg-amber-100 text-amber-900',ENVIADO:'bg-blue-100 text-blue-900',PAGADO:'bg-green-100 text-green-900',ANULADO:'bg-red-100 text-red-900'}[s]||'bg-slate-100')
export const cuentas=p=>[...new Set((p?.items||[]).map(i=>i.cuentaNumero))].sort((a,b)=>a-b).map(numero=>{
 const items=p.items.filter(i=>i.cuentaNumero===numero),pagos=(p.pagos||[]).filter(i=>i.cuentaNumero===numero)
 const total=items.reduce((s,i)=>s+cents(i.precio)*i.cantidad,0),pagado=pagos.reduce((s,i)=>s+cents(i.monto),0)
 return {numero,items,pagos,total:total/100,pagado:pagado/100,saldo:Math.max(0,total-pagado)/100}
})
export function useOperacion(){
 const busy=ref(false),error=ref(''),notice=ref(''),warning=ref('')
 async function run(fn,msg=''){
  if(busy.value)return false
  busy.value=true;error.value='';notice.value='';warning.value=''
  try{await fn();if(!warning.value&&msg)notice.value=msg;return true}
  catch(e){error.value=errorMessage(e);if(!e.response && e.config)error.value+=' Comprueba si la operación se registró antes de repetirla.';return false}
  finally{busy.value=false}
 }
 function impresion(r,msg='Operación guardada.',espera=true){const x=resultadoImpresion(r,msg,espera);notice.value=x.notice;warning.value=x.warning}
 return {busy,error,notice,warning,run,impresion}
}
