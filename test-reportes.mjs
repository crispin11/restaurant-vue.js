import assert from 'node:assert/strict'
import {mockAdapter} from './src/services/mock.js'
import {hoyLima,fecha,fechaCorta,monto,pct} from './src/utils/formato.js'
import {normalizar,desplazar,limites} from './src/utils/periodos.js'
const today=hoyLima()
const req=async(url,params={},token='demo-1')=>(await mockAdapter({method:'get',url,params,headers:{Authorization:'Bearer '+token}})).data
assert.equal(fecha('2026-12-10T02:30:00Z'),'09/12/2026 21:30')
assert.equal(fechaCorta('2026-12-10'),'10/12/2026')
assert.equal(hoyLima(new Date('2026-12-10T04:59:59Z')),'2026-12-09')
assert.equal(pct(Infinity),'—');assert.equal(monto(null),'—')
assert.equal(normalizar({periodo:'semana',fecha:'2026-12-10'},'2026-12-10').fecha,'2026-12-07')
assert.equal(desplazar({periodo:'mes',fecha:'2026-01'},-1).fecha,'2025-12')
assert.equal(limites({periodo:'mes',fecha:'2024-02'}).hasta,'2024-02-29')
assert.equal(normalizar({periodo:'dia',fecha:'2026-02-30'},'2026-12-10').fecha,'2026-12-10')
await assert.rejects(()=>req('/reportes/dashboard',{},'demo-2'),e=>e.response.status===403)
const d=await req('/reportes/dashboard');assert.equal(d.ventasPorHoraHoy.length,24);assert.equal(d.ultimos7Dias.length,7)
for(const q of [{periodo:'dia',fecha:today},{periodo:'semana',fecha:today},{periodo:'mes',fecha:today.slice(0,7)},{periodo:'anio',fecha:today.slice(0,4)},{periodo:'personalizado',desde:today.slice(0,7)+'-01',hasta:today}]){
 const v=await req('/reportes/ventas',q),p=await req('/reportes/ventas/pedidos',{...q,page:1,limit:20}),a=await req('/reportes/anulaciones',q)
 assert.equal(v.resumen.pedidosPagados,p.total);assert.equal(v.resumen.anulaciones.cantidad,a.total)
 assert.equal(Math.round(v.serie.reduce((s,x)=>s+x.ventas,0)*100),Math.round(v.resumen.ventasTotales*100))
 assert.equal(Math.round(v.porMetodoPago.reduce((s,x)=>s+x.monto,0)*100),Math.round(v.resumen.ventasTotales*100))
 assert.equal(Math.round(v.porCategoria.reduce((s,x)=>s+x.monto,0)*100),Math.round(v.resumen.ventasTotales*100))
 if(p.data.length){const detail=await req('/pedidos/'+p.data[0].id);assert.equal(detail.total,p.data[0].total)}
}
const q={periodo:'mes',fecha:today.slice(0,7)}
const csv=await req('/reportes/ventas/exportar',{...q,formato:'csv'});assert.ok((await csv.text()).includes('Código'))
const xlsx=await req('/reportes/ventas/exportar',{...q,formato:'xlsx'});assert.deepEqual([...new Uint8Array(await xlsx.arrayBuffer()).slice(0,4)],[80,75,3,4])
const c=new AbortController();c.abort();await assert.rejects(()=>mockAdapter({method:'get',url:'/reportes/dashboard',headers:{Authorization:'Bearer demo-1'},signal:c.signal}),e=>e.code==='ERR_CANCELED')
console.log('OK: roles, Lima, periodos, dashboard, conciliación, detalle, exportación CSV/XLSX y cancelación')
