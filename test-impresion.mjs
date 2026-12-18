import assert from 'node:assert/strict'
import {consultarHasta,pendiente,resultadoImpresion,mensajeAgente} from './src/utils/impresion.js'
let n=0
const r=await consultarHasta(async()=>({estado:++n===3?'IMPRESO':'PENDIENTE'}),t=>!pendiente(t),{interval:5,max:500})
assert.equal(r.estado,'IMPRESO')
assert.equal(await consultarHasta(async()=>({estado:'PENDIENTE'}),t=>!pendiente(t),{interval:5,max:25}),null)
const ctrl=new AbortController()
setTimeout(()=>ctrl.abort(),10)
assert.equal(await consultarHasta(async()=>({estado:'PENDIENTE'}),t=>!pendiente(t),{interval:100,max:500,signal:ctrl.signal}),null)
assert.equal(resultadoImpresion({impresion:{encolada:true,agenteConectado:false,trabajoIds:[1]}},'Pedido enviado a cocina').warning,mensajeAgente)
assert.equal(resultadoImpresion({impresion:{encolada:false,agenteConectado:false,trabajoIds:[]}},'Borrador guardado.',false).warning,'')
console.log('OK: polling, cancelación, timeout y avisos')
