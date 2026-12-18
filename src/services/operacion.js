import {api} from './api'
const get=(url,params,signal)=>api.get(url,{signal,params:Object.fromEntries(Object.entries(params||{}).filter(([,v])=>v!==''&&v!=null))}).then(r=>r.data)
const post=(url,body)=>api.post(url,body).then(r=>r.data)
const patch=(url,body)=>api.patch(url,body).then(r=>r.data)
const del=url=>api.delete(url).then(r=>r.data)
export const mesasApi={list:()=>get('/mesas'),create:b=>post('/mesas',b),update:(id,b)=>patch(`/mesas/${id}`,b)}
export const productosApi={carta:()=>get('/carta')}
export const pedidosApi={
 iniciarRegistro:()=>post("/pedidos/iniciar-registro"),cancelarRegistro:id=>del(`/pedidos/registro/${id}`),
 imprimirCuenta:(id,b)=>post(`/pedidos/${id}/imprimir-cuenta`,b),
 list:f=>get('/pedidos',f),detail:(id,signal)=>get(`/pedidos/${id}`,null,signal),create:b=>post('/pedidos',b),
 items:(id,b)=>patch(`/pedidos/${id}/items`,b),enviar:id=>post(`/pedidos/${id}/enviar`),
 reimprimir:id=>post(`/pedidos/${id}/reimprimir`),anular:(id,motivo)=>post(`/pedidos/${id}/anular`,{motivo}),
 unir:(id,mesaIds)=>post(`/pedidos/${id}/mesas`,{mesaIds}),separar:(id,m)=>del(`/pedidos/${id}/mesas/${m}`),
 dividir:(id,cuentas)=>post(`/pedidos/${id}/dividir`,{cuentas}),pagar:(id,b)=>post(`/pedidos/${id}/pagos`,b)
}
export const impresorasApi={list:()=>get('/impresoras'),create:b=>post('/impresoras',b),update:(id,b)=>patch(`/impresoras/${id}`,b),remove:id=>del(`/impresoras/${id}`),probar:id=>post(`/impresoras/${id}/probar`),verificar:id=>post(`/impresoras/${id}/verificar`),asignar:(id,impresoraId)=>patch(`/categorias/${id}/impresora`,{impresoraId})}

export const impresionApi={estado:signal=>get('/impresion/estado',null,signal),trabajos:(f,signal)=>get('/impresion/trabajos',f,signal),trabajo:(id,signal)=>get(`/impresion/trabajos/${id}`,null,signal),reintentar:id=>post(`/impresion/trabajos/${id}/reintentar`)}
export const agentesApi={list:()=>get('/agentes'),create:nombre=>post('/agentes',{nombre}),regenerar:id=>post(`/agentes/${id}/regenerar-key`)}
