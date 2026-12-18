import {api} from './api'
const get=async(path,params,signal)=>(await api.get(path,{params,signal})).data
export const reportesApi={
 dashboard:signal=>get('/reportes/dashboard',{},signal),
 ventas:(p,signal)=>get('/reportes/ventas',p,signal),
 pedidos:(p,signal)=>get('/reportes/ventas/pedidos',p,signal),
 anulaciones:(p,signal)=>get('/reportes/anulaciones',p,signal),
 exportar:async(p,signal)=>(await api.get('/reportes/ventas/exportar',{params:p,signal,responseType:'blob'})).data
}
