export const pendiente=t=>['PENDIENTE','IMPRIMIENDO'].includes(t?.estado)
export const fallido=t=>['ERROR','EXPIRADO'].includes(t?.estado)
export const mensajeAgente='La PC de cocina está desconectada. La comanda se imprimirá cuando se reconecte.'
export const mensajePrueba='No se pudo imprimir. Revisa que la impresora esté encendida, conectada al WiFi del restaurante y en la misma red que la PC de cocina, y que la IP y el puerto sean correctos.'
export const mensajeTimeout='El agente no respondió. Revisa que la PC de cocina esté encendida.'
export function resultadoImpresion(r,msg,espera=true){
 const i=r?.impresion
 return {notice:msg,warning:espera&&i?.agenteConectado===false?mensajeAgente:espera&&i?.encolada===false&&i?.trabajoIds?.length===0?'No se encolaron trabajos de impresión. Revisa el detalle.':''}
}
// Cada consulta se ejecuta secuencialmente, con un límite de tiempo real y cancelación.
export async function consultarHasta(fetch,terminado,{interval=1000,max=15000,signal,onData=()=>{}}={}){
 const ctrl=new AbortController()
 const cancelar=()=>ctrl.abort()
 if(signal?.aborted)cancelar()
 signal?.addEventListener('abort',cancelar,{once:true})
 const timer=setTimeout(cancelar,max)
 try{
  while(!ctrl.signal.aborted){
   const data=await fetch(ctrl.signal)
   if(ctrl.signal.aborted)break
   onData(data)
   if(terminado(data))return data
   await new Promise(resolve=>{
    const fin=()=>{clearTimeout(t);ctrl.signal.removeEventListener('abort',fin);resolve()}
    const t=setTimeout(fin,interval);ctrl.signal.addEventListener('abort',fin,{once:true})
    if(ctrl.signal.aborted)fin()
   })
  }
  return null
 }catch(e){if(ctrl.signal.aborted)return null;throw e}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',cancelar)}
}
