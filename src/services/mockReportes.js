import {hoyLima,hora,fechaCorta} from '../utils/formato.js'
import {normalizar,limites,desplazar,dias,valido} from '../utils/periodos.js'
const sum=(a,fn)=>a.reduce((s,x)=>s+Math.round(Number(fn(x)||0)*100),0)/100
const count=(a,fn)=>a.reduce((s,x)=>s+Number(fn(x)||0),0)
const ratio=(a,b)=>b?Math.round(a/b*10000)/100:0
const variacion=(a,b)=>b?Math.round((a-b)/b*10000)/100:null
const round=x=>Math.round(x*100)/100
const group=(a,key)=>{const m=new Map();for(const x of a){const k=key(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return [...m.entries()]}
const dateOf=(p,k)=>p[k]?hoyLima(new Date(p[k])):''
const hourOf=(p,k)=>Number(hora(p[k]).split(':')[0])
const money=p=>Number(p.total)
const qty=p=>count(p.items||[],i=>i.cantidad)
const paidDate='pagadoAt',cancelDate='anuladoAt'
const labelDate=s=>fechaCorta(s)
const hourLabel=h=>String(h).padStart(2,'0')+':00'
const weekday=s=>new Intl.DateTimeFormat('es-PE',{weekday:'short',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'))
const monthLabel=s=>new Intl.DateTimeFormat('es-PE',{month:'short',timeZone:'UTC'}).format(new Date(s+'-01T12:00:00Z'))
const label=(p,r)=>p.periodo==='dia'?labelDate(r.desde):p.periodo==='mes'?`${monthLabel(p.fecha)} ${p.fecha.slice(0,4)}`:p.periodo==='anio'?p.fecha:`${p.periodo==='semana'?'Semana · ':''}${labelDate(r.desde)} al ${labelDate(r.hasta)}`
export function seedReportes(orders,products,mesas){
 const today=hoyLima(),now=new Date(),nowHour=Number(hora(now).split(':')[0]),nowMin=Number(hora(now).split(':')[1])
 const menu=products.filter(p=>p.precio!=null&&p.tipoPrecio==='FIJO')
 let id=1000000
 for(let back=210;back>=0;back--){
  const day=dias(today,-back),n=back%7===2?4:6+back%5
  for(let k=0;k<n;k++){
   const h=11+(k*2+back)%10,minute=(k*7+back)%60
   if(back===0&&(h>nowHour||h===nowHour&&minute>nowMin))continue
   const time=day+'T'+hourLabel(h).slice(0,2)+':'+String(minute).padStart(2,'0')+':00-05:00'
   const when=new Date(time).toISOString(),created=new Date(+new Date(when)-25*60000).toISOString(),pid=++id
   const items=[menu[(k+back)%menu.length],menu[(k+back+2)%menu.length]].map((p,j)=>({id:++id,productoId:p.id,presentacionId:null,nombre:p.nombre,precio:Number(p.precio),cantidad:1+(k+j)%3,nota:null,enviado:true,cuentaNumero:1}))
   const total=sum(items,i=>i.precio*i.cantidad),anulado=(back+k)%29===0,mozo={id:2,nombre:'Mesero demo'},m=mesas[(k+back)%mesas.length]
   orders.push({id:pid,codigo:'DEMO-'+String(pid-1000000).padStart(5,'0'),estado:anulado?'ANULADO':'PAGADO',mesas:[{id:m.id,nombre:m.nombre}],mozo,items,total,pagos:anulado?[]:[{id:++id,pedidoId:pid,cuentaNumero:1,monto:total,metodo:['EFECTIVO','TARJETA','YAPE_PLIN'][(k+back)%3],fecha:when}],notaGeneral:null,motivoAnulacion:anulado?['Cliente se retiró','Error de registro','Cambio de pedido'][k%3]:null,createdAt:created,updatedAt:when,enviadoAt:created,pagadoAt:anulado?null:when,anuladoAt:anulado?when:null})
  }
 }
}
function select(orders,r,k,cutoff){return orders.filter(p=>{const d=dateOf(p,k);return d>=r.desde&&d<=r.hasta&&(!cutoff||d!==r.hasta||hora(p[k])<=cutoff)})}
function resumen(p,a,days){
 const ventas=sum(p,money)
 return {ventasTotales:ventas,pedidosPagados:p.length,ticketPromedio:p.length?round(ventas/p.length):0,itemsVendidos:count(p,qty),promedioPorDia:round(ventas/Math.max(1,days)),anulaciones:{cantidad:a.length,monto:sum(a,money)}}
}
function pagos(p){
 const rows=p.flatMap(x=>(x.pagos||[]).map(y=>({...y,pedidoId:x.id}))),total=sum(rows,x=>x.monto)
 return group(rows,x=>x.metodo).map(([metodo,a])=>({metodo,monto:sum(a,x=>x.monto),pedidos:new Set(a.map(x=>x.pedidoId)).size,porcentaje:ratio(sum(a,x=>x.monto),total)})).sort((a,b)=>b.monto-a.monto)
}
function porProducto(p,products,cats){
 const total=sum(p,money),items=p.flatMap(x=>x.items||[])
 return group(items,x=>x.productoId).map(([productoId,a])=>{const product=products.find(x=>x.id===productoId),categoriaId=product?.categoriaId??null;const monto=sum(a,x=>x.precio*x.cantidad);return {productoId,nombre:product?.nombre||a[0].nombre,categoriaId,categoria:cats.find(x=>x.id===categoriaId)?.nombre||'Sin categoría',cantidad:count(a,x=>x.cantidad),monto,porcentaje:ratio(monto,total)}}).sort((a,b)=>b.monto-a.monto)
}
function porCategoria(prods,total){return group(prods,x=>x.categoriaId).map(([categoriaId,a])=>{const monto=sum(a,x=>x.monto);return {categoriaId,nombre:a[0].categoria,cantidad:count(a,x=>x.cantidad),monto,porcentaje:ratio(monto,total)}}).sort((a,b)=>b.monto-a.monto)}
function porMozo(p){return group(p,x=>x.mozo?.id).map(([mozoId,a])=>({mozoId,nombre:a[0].mozo?.nombre,pedidos:a.length,ventas:sum(a,money),ticketPromedio:round(sum(a,money)/a.length)})).sort((a,b)=>b.ventas-a.ventas)}
function horaRows(p){return Array.from({length:24},(_,hora)=>{const a=p.filter(x=>hourOf(x,paidDate)===hora);return {hora,ventas:sum(a,money),pedidos:a.length}})}
function best(rows){return [...rows].filter(x=>x.ventas>0).sort((a,b)=>b.ventas-a.ventas)[0]||null}
function daysBetween(a,b){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000)+1}
function serieRows(p,r,prev,cur,old){
 const daily=(a,d)=>a.filter(x=>dateOf(x,paidDate)===d),monthly=(a,d)=>a.filter(x=>dateOf(x,paidDate).slice(0,7)===d),hourly=(a,h)=>a.filter(x=>hourOf(x,paidDate)===h)
 const out=(clave,etiqueta,a,b)=>({clave,etiqueta,ventas:sum(a,money),pedidos:a.length,ventasAnterior:sum(b,money)})
 if(p.periodo==='dia')return Array.from({length:24},(_,h)=>out(String(h),hourLabel(h),hourly(cur,h),hourly(old,h)))
 if(p.periodo==='anio')return Array.from({length:12},(_,i)=>{const m=String(i+1).padStart(2,'0'),s=p.fecha+'-'+m;return out(s,monthLabel(s),monthly(cur,s),monthly(old,prev.desde.slice(0,4)+'-'+m))})
 const n=daysBetween(r.desde,r.hasta)
 return Array.from({length:n},(_,i)=>{const s=dias(r.desde,i),prevDay=dias(prev.desde,i);return out(s,labelDate(s).slice(0,5),daily(cur,s),prevDay<=prev.hasta?daily(old,prevDay):[])})
}
export function mockReportes(path,q,orders,products,cats,mesas){
 const today=hoyLima(),now=new Date(),cut=hora(now)
 if(path==='/reportes/dashboard'){
  const cur=select(orders,{desde:today,hasta:today},paidDate),last=dias(today,-7),before=select(orders,{desde:last,hasta:last},paidDate),beforeCut=before.filter(p=>hora(p.pagadoAt)<=cut),y=dias(today,-1),yesterday=select(orders,{desde:y,hasta:y},paidDate).filter(p=>hora(p.pagadoAt)<=cut),a=select(orders,{desde:today,hasta:today},cancelDate)
  const h=resumen(cur,a,1),month=mockReportes('/reportes/ventas',{periodo:'mes',fecha:today.slice(0,7)},orders,products,cats,mesas)
  const open=orders.filter(p=>['PENDIENTE','ENVIADO'].includes(p.estado)),active=mesas.filter(m=>m.activa),occupied=active.filter(m=>m.estado==='OCUPADA').length
  const min=open.length?Math.max(0,Math.floor((+now-Math.min(...open.map(p=>+new Date(p.createdAt))))/60000)):0
  return {generadoEn:now.toISOString(),hoy:{ventas:h.ventasTotales,pedidos:h.pedidosPagados,ticketPromedio:h.ticketPromedio,itemsVendidos:h.itemsVendidos,anulaciones:h.anulaciones},comparacion:{hoyVsMismoDiaSemanaPasada:{ventasAhora:h.ventasTotales,ventasSemanaPasada:sum(beforeCut,money),variacionPct:variacion(h.ventasTotales,sum(beforeCut,money)),pedidosAhora:cur.length,pedidosSemanaPasada:beforeCut.length,hastaHora:cut},hoyVsAyer:{ventas:sum(yesterday,money),variacionPct:variacion(h.ventasTotales,sum(yesterday,money))}},ventasPorHoraHoy:horaRows(cur),ventasPorHoraSemanaPasada:horaRows(before),ultimos7Dias:Array.from({length:7},(_,i)=>{const fecha=dias(today,i-6),p=select(orders,{desde:fecha,hasta:fecha},paidDate);return {fecha,dia:weekday(fecha),ventas:sum(p,money),pedidos:p.length}}),mes:{ventas:month.resumen.ventasTotales,pedidos:month.resumen.pedidosPagados,ticketPromedio:month.resumen.ticketPromedio,variacionVsMesAnteriorPct:month.comparacion.ventas.variacionPct,parcial:month.comparacion.parcial},topProductosHoy:porProducto(cur,products,cats).slice(0,5),metodosPagoHoy:pagos(cur),mozosHoy:porMozo(cur),mesas:{total:active.length,ocupadas:occupied,libres:active.length-occupied},pedidosAbiertos:{cantidad:open.length,monto:sum(open,money),minutosMasAntiguo:min},alertas:open.length?[{tipo:'PEDIDOS',severidad:'INFO',mensaje:`Hay ${open.length} pedidos abiertos.`}]:[]}
 }
 if(!['/reportes/ventas','/reportes/ventas/pedidos','/reportes/anulaciones','/reportes/ventas/exportar'].includes(path))throw Object.assign(new Error('Endpoint de reportes no disponible.'),{status:404})
 const invalid=()=>{throw Object.assign(new Error('Parámetros del periodo inválidos.'),{status:400})}
 if(!['dia','semana','mes','anio','personalizado'].includes(q.periodo))invalid()
 if(q.periodo==='personalizado'){if(!valido(q.desde)||!valido(q.hasta)||q.desde>q.hasta||q.hasta>today)invalid()}
 else if(q.periodo==='mes'&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(q.fecha||'')||q.periodo==='anio'&&!/^[1-9]\d{3}$/.test(q.fecha||'')||['dia','semana'].includes(q.periodo)&&!valido(q.fecha))invalid()
 if(path.endsWith('/exportar')&&!['xlsx','csv'].includes(q.formato))invalid()
 const p=normalizar(q,today),r=limites(p),pr=desplazar(p,-1),prev=limites(pr)
 const enCurso=r.hasta>=today,visible={...r,hasta:enCurso?today:r.hasta}
 const elapsed=daysBetween(visible.desde,visible.hasta),prevCut=enCurso?{...prev,hasta:[dias(prev.desde,elapsed-1),prev.hasta].sort()[0]}:prev
 const cur=select(orders,visible,paidDate),old=select(orders,prevCut,paidDate,enCurso?cut:null),an=select(orders,visible,cancelDate),oldAn=select(orders,prevCut,cancelDate,enCurso?cut:null)
 const a=resumen(cur,an,elapsed),b=resumen(old,oldAn,daysBetween(prevCut.desde,prevCut.hasta))
 const page=Math.max(1,Number(q.page)||1),limit=Math.min(100,Math.max(1,Number(q.limit)||20))
 const sort=(arr,k)=>[...arr].sort((a,b)=>String(b[k]).localeCompare(String(a[k])))
 const rows=sort(cur,paidDate).map(x=>({id:x.id,codigo:x.codigo,mesas:x.mesas,mozo:x.mozo,total:x.total,metodos:[...new Set(x.pagos.map(p=>p.metodo))],items:qty(x),pagadoEn:x.pagadoAt}))
 if(path==='/reportes/ventas/pedidos')return {data:rows.slice((page-1)*limit,page*limit),total:rows.length}
 if(path==='/reportes/anulaciones'){const data=sort(an,cancelDate).map(x=>({id:x.id,codigo:x.codigo,mozo:x.mozo,motivo:x.motivoAnulacion,monto:x.total,anuladoEn:x.anuladoAt}));return {data:data.slice((page-1)*limit,page*limit),total:data.length,resumen:{cantidad:data.length,monto:sum(data,x=>x.monto),porMotivo:group(data,x=>x.motivo).map(([motivo,a])=>({motivo,cantidad:a.length}))}}}
 if(path==='/reportes/ventas/exportar')return archivo(q.formato,[['Código','Mesas','Mozo','Métodos','Total PEN','Fecha de pago (Lima)'],...rows.map(x=>[x.codigo,x.mesas.map(m=>m.nombre).join(' + '),x.mozo.nombre,x.metodos.join(' / '),x.total,fechaCorta(x.pagadoEn)+' '+hora(x.pagadoEn)])])
 const comp=k=>({anterior:b[k],variacionPct:variacion(a[k],b[k])})
 const series=serieRows(p,r,prev,cur,old),prods=porProducto(cur,products,cats),top=Math.min(50,Math.max(1,Number(q.limite)||10))
 const days=group(cur,x=>dateOf(x,paidDate)).map(([etiqueta,a])=>({etiqueta,ventas:sum(a,money)})),months=group(cur,x=>dateOf(x,paidDate).slice(0,7)).map(([etiqueta,a])=>({etiqueta,ventas:sum(a,money)}))
 return {periodo:{tipo:p.periodo,...r,etiqueta:label(p,r),enCurso},anterior:{...prev,etiqueta:label(pr,prev)},resumen:a,comparacion:{parcial:enCurso,ventas:comp('ventasTotales'),pedidos:comp('pedidosPagados'),ticketPromedio:comp('ticketPromedio')},serie:series,porMetodoPago:pagos(cur),porCategoria:porCategoria(prods,a.ventasTotales),topProductos:prods.slice(0,top),menosVendidos:[...prods].sort((a,b)=>a.monto-b.monto).slice(0,top),porMozo:porMozo(cur),insights:{horaPico:best(horaRows(cur).map(x=>({...x,etiqueta:hourLabel(x.hora)}))),diaMasFuerte:best(days),mesMasFuerte:best(months)}}
}
// ZIP sin compresión para un XLSX real de demostración, sin dependencia de exportación adicional.
const enc=new TextEncoder()
function crc32(a){let c=0xffffffff;for(const b of a){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function zip(files){
 const parts=[],central=[];let offset=0,size=0
 for(const [name,text] of Object.entries(files)){
  const n=enc.encode(name),b=enc.encode(text),crc=crc32(b),h=new Uint8Array(30),v=new DataView(h.buffer),c=new Uint8Array(46),w=new DataView(c.buffer)
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true)
  w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint32(16,crc,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true)
  parts.push(h,n,b);central.push(c,n);offset+=h.length+n.length+b.length;size+=c.length+n.length
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length/2,true);v.setUint16(10,central.length/2,true);v.setUint32(12,size,true);v.setUint32(16,offset,true)
 return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
const xml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
function archivo(formato,rows){
 if(formato==='csv')return new Blob(['\uFEFF',rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships'
 return zip({'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>','_rels/.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="Ventas demo" sheetId="1" r:id="rId1"/></sheets></workbook>`,'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map((x,j)=>typeof x==='number'?`<c r="${String.fromCharCode(65+j)}${i+1}"><v>${x}</v></c>`:`<c r="${String.fromCharCode(65+j)}${i+1}" t="inlineStr"><is><t>${xml(x)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`})
}
