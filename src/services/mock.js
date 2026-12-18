import {seedReportes,mockReportes} from './mockReportes.js'
import {hoyLima} from '../utils/formato.js'
// Simulación local en memoria. No realiza conexiones ni pagos reales.
const now=()=>new Date().toISOString()
const copy=x=>JSON.parse(JSON.stringify(x))
let seq=100
const uid=()=>++seq
const users=[{id:1,name:'Administrador demo',email:'admin@demo.test',role:'ADMIN',isActive:true,createdAt:now()},{id:2,name:'Mesero demo',email:'mesero@demo.test',role:'MESERO',isActive:true,createdAt:now()}]
const passwords=new Map([[1,'demo1234'],[2,'demo1234']])
const mesas=Array.from({length:12},(_,i)=>({id:i+1,nombre:String(i+1),capacidad:i%3===0?6:4,activa:true}))
const printers=[{id:1,nombre:'Cocina demo',tipoConexion:'RED',ip:'192.168.1.50',puerto:9100,anchoPapel:80,copias:1,sonidoAlImprimir:true,esPredeterminada:true,activa:true,estadoConexion:'DESCONOCIDO',ultimaVerificacion:null},{id:2,nombre:'Barra demo (sin conexión)',tipoConexion:'RED',ip:'192.168.1.51',puerto:9100,anchoPapel:80,copias:1,sonidoAlImprimir:true,esPredeterminada:false,activa:true,estadoConexion:'DESCONOCIDO',ultimaVerificacion:null}]
const cats=['Ceviches','Frituras','Bebidas','Fuentes','Combos'].map((nombre,i)=>({id:i+1,nombre,descripcion:null,activo:true,impresoraId:null,createdAt:now(),updatedAt:now()}))
const prod=(id,nombre,categoriaId,precio,tipoPrecio='FIJO',presentaciones=[],componentes=[])=>({id,nombre,categoriaId,precio:precio==null?null:String(precio),tipoPrecio,tipoProducto:componentes.length?'COMBO':'INDIVIDUAL',activo:true,disponible:true,visibleEnCarta:true,descripcion:null,presentaciones,componentes,createdAt:now(),updatedAt:now()})
const products=[prod(1,'Ceviche simple',1,45),prod(2,'Ceviche mixto',1,50),prod(3,'Chicharrón',2,40),prod(4,'Chicha morada',3,12),prod(5,'Chita frita',2,null,'VARIABLE'),prod(6,'Fuente de ceviche',4,null,'POR_PRESENTACION',[{id:61,productoId:6,nombre:'Mediana',precio:'80',activo:true},{id:62,productoId:6,nombre:'Grande',precio:'100',activo:true}]),prod(7,'Combo marino',5,55,'FIJO',[],[{id:71,productoId:1,cantidad:1},{id:72,productoId:4,cantidad:1}])]
const orders=[],jobs=[]
seedReportes(orders,products,mesas)
export const mockControl={desconectado:false,errorImpresion:false}
const agents=[{id:1,nombre:'PC cocina demo',estado:'CONECTADO',activo:true,ultimoLatido:now()}]
let ultimoLatido=now()
const connected=()=>!mockControl.desconectado&&agents.some(a=>a.activo)
const status=()=>{if(connected())ultimoLatido=now();return {agenteConectado:connected(),ultimoLatido,impresoras:printers.map(p=>({id:p.id,nombre:p.nombre,estadoConexion:p.estadoConexion}))}}
const emptyPrint=()=>({encolada:false,agenteConectado:connected(),trabajoIds:[]})
const publicJob=({id,tipo,estado,error,pedidoId,impresoraId,creadoEn})=>({id,tipo,estado,error,pedidoId,impresoraId,creadoEn})
const orderView=p=>({...p,impresiones:jobs.filter(j=>j.pedidoId===p.id).map(publicJob)})
function tick(){
 const t=Date.now()
 for(const j of jobs){
  if(!['PENDIENTE','IMPRIMIENDO'].includes(j.estado))continue
  if(t-j.started>60000){j.estado='EXPIRADO';j.error='Tiempo de espera simulado agotado';continue}
  if(!connected()){j.estado='PENDIENTE';j.claimed=null;continue}
  if(!j.claimed){j.claimed=t;j.estado='IMPRIMIENDO';continue}
  if(t-j.claimed<1800)continue
  const pr=printers.find(p=>p.id===j.impresoraId)
  const success=!!pr?.activa&&!mockControl.errorImpresion
  if(pr){pr.estadoConexion=success?'CONECTADA':'SIN_CONEXION';pr.ultimaVerificacion=now()}
  j.estado=success?'IMPRESO':'ERROR';j.error=success?null:'Conexión simulada fallida'
  if(success&&j.tipo!=='ANULACION'&&j.pedidoId!=null){
   const p=orders.find(x=>x.id===j.pedidoId)
   for(const row of j.rows){const i=p?.items.find(x=>x.id===row.id);if(i&&i.cantidad===row.cantidad&&i.nota===row.nota)i.enviado=true}
  }
 }
}
function queue(pr,pedidoId,tipo,rows=[]){const j={id:uid(),impresoraId:pr?.id??null,pedidoId,tipo,estado:'PENDIENTE',error:null,creadoEn:now(),started:Date.now(),claimed:null,rows:copy(rows)};jobs.unshift(j);return j.id}
function jobAccess(user,j){if(user.role!=='ADMIN'){ensure(j.pedidoId!=null,'Acceso denegado.',403);order(user,j.pedidoId)}return j}

const active=p=>['PENDIENTE','ENVIADO'].includes(p.estado)
const money=x=>Math.round(Number(x)*100)
const sum=p=>p.items.reduce((s,i)=>s+money(i.precio)*i.cantidad,0)/100
const paid=p=>p.pagos.reduce((s,i)=>s+money(i.monto),0)
const available=p=>p.activo&&p.disponible&&cats.find(c=>c.id===p.categoriaId)?.activo
const visible=p=>available(p)&&p.visibleEnCarta&&(p.tipoPrecio!=='POR_PRESENTACION'||p.presentaciones.some(x=>x.activo))&&p.componentes.every(x=>{const q=products.find(y=>y.id===x.productoId);return q&&available(q)})
const decorate=p=>({...p,categoria:cats.find(c=>c.id===p.categoriaId),componentes:p.componentes.map(x=>({...x,producto:products.find(y=>y.id===x.productoId)}))})
const mesaList=()=>mesas.map(m=>{const p=orders.find(p=>active(p)&&p.mesas.some(x=>x.id===m.id));return {...m,estado:p?'OCUPADA':'LIBRE',pedidoId:p?.id??null}})
function printOrder(p,tipo='COMANDA',items=p.items.filter(i=>!i.enviado&&!jobs.some(j=>j.pedidoId===p.id&&['PENDIENTE','IMPRIMIENDO'].includes(j.estado)&&j.tipo!=='ANULACION'&&j.rows.some(r=>r.id===i.id&&r.cantidad===i.cantidad&&r.nota===i.nota)))){
 const groups=new Map()
 for(const i of items){const product=products.find(x=>x.id===i.productoId),cat=cats.find(x=>x.id===product?.categoriaId),printer=printers.find(x=>x.id===cat?.impresoraId)||printers.find(x=>x.esPredeterminada&&x.activa);const k=printer?.id??null;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}
 const trabajoIds=[...groups].map(([k,rows])=>queue(printers.find(x=>x.id===k),p.id,tipo,rows))
 return {encolada:trabajoIds.length>0,agenteConectado:connected(),trabajoIds}
}
const combinePrint=(a,b)=>({encolada:a.encolada||b.encolada,agenteConectado:connected(),trabajoIds:[...a.trabajoIds,...b.trabajoIds]})
const err=(status,message)=>{throw {status,message}}
function ensure(cond,msg,status=400){if(!cond)err(status,msg)}
function find(list,id){const x=list.find(x=>x.id===Number(id));ensure(x,'Registro no encontrado.',404);return x}
function free(ids){ensure(Array.isArray(ids)&&ids.length&&new Set(ids).size===ids.length,'Selecciona mesas distintas.');return ids.map(id=>{const m=find(mesaList(),id);ensure(m.activa&&m.estado==='LIBRE',`La mesa ${m.nombre} no está libre.`,409);return {id:m.id,nombre:m.nombre}})}
function item(b,user){const p=find(products,b.productoId);ensure(visible(p),'Producto no disponible.',409);ensure(Number.isInteger(b.cantidad)&&b.cantidad>=1&&b.cantidad<=999,'Cantidad inválida.');let price=p.precio,nombre=p.nombre;if(p.tipoPrecio==='POR_PRESENTACION'){const pr=find(p.presentaciones,b.presentacionId);ensure(pr.activo,'Presentación inactiva');price=pr.precio;nombre+=' · '+pr.nombre}if(p.tipoPrecio==='VARIABLE'&&b.precioUnitario!=null){ensure(user.role==='ADMIN','Precio manual solo para administrador.',403);price=b.precioUnitario}ensure(price!=null&&Number(price)>=0,'Precio no configurado.');return {id:uid(),productoId:p.id,presentacionId:b.presentacionId??null,nombre,precio:Number(price),cantidad:b.cantidad,nota:b.nota||null,enviado:false,cuentaNumero:1}}
function touch(p){p.total=sum(p);p.updatedAt=now();return p}
function order(user,id){const p=find(orders,id);ensure(user.role==='ADMIN'||p.mozo.id===user.id,'El pedido pertenece a otro mesero.',403);return p}
function catView(c){return {...c,_count:{productos:products.filter(p=>p.categoriaId===c.id).length},impresora:printers.find(p=>p.id===c.impresoraId)||null}}
function filter(arr,q){return arr.filter(x=>Object.entries(q).every(([k,v])=>v==null||v===''||!['activo','disponible','categoriaId'].includes(k)||String(x[k])===String(v))).filter(x=>!q.buscar||x.nombre.toLowerCase().includes(String(q.buscar).toLowerCase()))}
function dispatch(method,path,b,q,user){
 const [a,id,sub,extra]=path.split('/').filter(Boolean),n=Number(id)
 tick()
 if(a==='auth'){if(id==='login'){const u=users.find(x=>x.email===b.email&&x.isActive&&passwords.get(x.id)===b.password);ensure(u,'Credenciales incorrectas.',401);return {access_token:`demo-${u.id}`,token_type:'Bearer',user:u}}ensure(user?.isActive,'Sesión inválida.',401);return user}
 ensure(user?.isActive,'Sesión inválida.',401)
 if(['reportes','users','agentes','impresoras','categorias','productos','presentaciones','combos'].includes(a)||(a==='mesas'&&method!=='get'))ensure(user.role==='ADMIN','Acceso denegado.',403)
 if(a==='reportes'&&method==='get')return mockReportes(path,q,orders,products,cats,mesaList())
 if(a==='agentes'){
  if(!id&&method==='get')return agents.map(a=>({...a,estado:connected()?'CONECTADO':'DESCONECTADO',ultimoLatido}))
  if(!id&&method==='post'){ensure(b.nombre?.trim(),'Nombre obligatorio.');const agent={id:uid(),nombre:b.nombre,activo:true,estado:'DESCONECTADO',ultimoLatido:null};agents.push(agent);return {id:agent.id,apiKey:'demo-'+uid()+'-solo-simulacion'}}
  if(sub==='regenerar-key'){find(agents,n);return {apiKey:'demo-'+uid()+'-solo-simulacion'}}
 }
 if(a==='impresion'){
  if(id==='estado'&&method==='get')return status()
  if(id==='trabajos'){
   if(!sub&&method==='get'){
    const data=jobs.filter(j=>(user.role==='ADMIN'||orders.some(p=>p.id===j.pedidoId&&p.mozo.id===user.id))&&(!q.pedidoId||j.pedidoId===Number(q.pedidoId))&&(!q.impresoraId||j.impresoraId===Number(q.impresoraId))&&(!q.estado||j.estado===q.estado))
    const page=Number(q.page||1);return {data:data.slice((page-1)*20,page*20).map(publicJob),total:data.length}
   }
   const j=jobAccess(user,find(jobs,sub))
   if(method==='get')return publicJob(j)
   if(extra==='reintentar'){ensure(['ERROR','EXPIRADO'].includes(j.estado),'El trabajo no se puede reintentar.',409);j.estado='PENDIENTE';j.error=null;j.started=Date.now();j.claimed=null;return {trabajoId:j.id}}
  }
 }
 if(a==='mesas'){if(method==='get')return mesaList();if(method==='post'){const m={id:uid(),...b,activa:true};mesas.push(m);return m}const m=find(mesas,n);if(b.activa===false)ensure(find(mesaList(),n).estado==='LIBRE','Mesa ocupada.',409);return Object.assign(m,b)}
 if(a==='carta')return cats.filter(c=>c.activo&&(!q.categoriaId||c.id===Number(q.categoriaId))).map(c=>({...c,productos:products.filter(p=>p.categoriaId===c.id&&visible(p)&&(!q.buscar||p.nombre.toLowerCase().includes(String(q.buscar).toLowerCase()))).map(p=>({...decorate(p),presentaciones:p.presentaciones.filter(x=>x.activo)}))})).filter(c=>c.productos.length)
 if(a==='pedidos'){
  if(!id&&method==='get'){let data=orders.filter(p=>(user.role==='ADMIN'||p.mozo.id===user.id)&&(!q.estado||p.estado===q.estado)&&(!q.mesaId||p.mesas.some(x=>x.id===Number(q.mesaId)))&&(!q.mozoId||p.mozo.id===Number(q.mozoId))&&(!q.desde||hoyLima(new Date(p.createdAt))>=q.desde)&&(!q.hasta||hoyLima(new Date(p.createdAt))<=q.hasta)).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))||b.id-a.id);const page=Number(q.page||1),limit=Number(q.limit||20);return {data:data.slice((page-1)*limit,page*limit),total:data.length}}
  if(!id&&method==='post'){const ms=free(b.mesaIds);ensure(b.items?.length,'Agrega productos.');const items=b.items.map(x=>item(x,user)),id=uid(),p={id,codigo:'PED-'+String(id).padStart(6,'0'),estado:b.enviarACocina===false?'PENDIENTE':'ENVIADO',mesas:ms,mozo:{id:user.id,nombre:user.name},items,total:0,pagos:[],notaGeneral:b.notaGeneral||null,motivoAnulacion:null,createdAt:now(),updatedAt:now(),enviadoAt:b.enviarACocina===false?null:now(),pagadoAt:null,anuladoAt:null};orders.push(p);return {pedido:touch(p),impresion:p.estado==='ENVIADO'?printOrder(p):emptyPrint()}}
  const p=order(user,n);if(!sub&&method==='get')return orderView(p);ensure(active(p),'Pedido cerrado.')
  if(sub==='enviar'){ensure(p.estado==='PENDIENTE','El pedido ya fue enviado.');p.estado='ENVIADO';p.enviadoAt=now();return {pedido:touch(p),impresion:printOrder(p)}}
  if(sub==='reimprimir'){ensure(p.estado==='ENVIADO','Pedido no enviado.');return {impresion:printOrder(p,'REIMPRESION',p.items)}}
  if(sub==='anular'){ensure(user.role==='ADMIN','Solo administrador.',403);ensure(!p.pagos.length&&b.motivo?.trim(),'No se puede anular o falta motivo.');p.estado='ANULADO';p.motivoAnulacion=b.motivo;p.anuladoAt=now();return {pedido:touch(p),impresion:printOrder(p,'ANULACION',p.items.filter(i=>i.enviado))}}
  if(sub==='mesas'){if(method==='post')p.mesas.push(...free(b.mesaIds));else{ensure(p.mesas.length>1,'No se puede separar la última mesa.');ensure(p.mesas.some(m=>m.id===Number(extra)),'Mesa no asociada.');p.mesas=p.mesas.filter(m=>m.id!==Number(extra))}return touch(p)}
  if(sub==='items'){const next=copy(p.items),ann=[];for(const x of [...(b.modificar||[]),...(b.quitar||[])]){const i=find(next,x.itemId);ensure(!p.pagos.some(y=>y.cuentaNumero===i.cuentaNumero),'La cuenta tiene pagos.');const quitar=(b.quitar||[]).some(y=>y.itemId===x.itemId);if(i.enviado&&(quitar||x.cantidad<i.cantidad))ensure(x.motivo?.trim(),'Motivo obligatorio.');if(i.enviado&&(quitar||x.cantidad<i.cantidad||('nota'in x&&x.nota!==i.nota)))ann.push({...i});if(quitar)next.splice(next.indexOf(i),1);else{if('cantidad'in x){ensure(Number.isInteger(x.cantidad)&&x.cantidad>=1&&x.cantidad<=999,'Cantidad inválida.');if(x.cantidad>i.cantidad)i.enviado=false;i.cantidad=x.cantidad}if('nota'in x){i.nota=x.nota;i.enviado=false}}}next.push(...(b.agregar||[]).map(x=>item(x,user)));ensure(next.length,'No se puede retirar el último producto.');p.items=next;const a=p.estado==='ENVIADO'?printOrder(p,'ANULACION',ann):emptyPrint(),r=p.estado==='ENVIADO'?printOrder(p):emptyPrint();return {pedido:touch(p),impresion:combinePrint(a,r)}}
  if(sub==='dividir'){ensure(!p.pagos.length,'Ya existen pagos.');const all=b.cuentas.flatMap(c=>c.itemIds);ensure(all.length===p.items.length&&new Set(all).size===all.length&&p.items.every(i=>all.includes(i.id))&&new Set(b.cuentas.map(c=>c.numero)).size===b.cuentas.length,'División inválida.');for(const c of b.cuentas)for(const id of c.itemIds)find(p.items,id).cuentaNumero=c.numero;return touch(p)}
  if(sub==='pagos'){ensure(p.estado==='ENVIADO','Envía el pedido antes de cobrar.');const saldo=p.items.filter(i=>i.cuentaNumero===b.cuentaNumero).reduce((s,i)=>s+money(i.precio)*i.cantidad,0)-p.pagos.filter(i=>i.cuentaNumero===b.cuentaNumero).reduce((s,i)=>s+money(i.monto),0);ensure(money(b.monto)>=1&&money(b.monto)<=saldo&&['EFECTIVO','TARJETA','YAPE_PLIN'].includes(b.metodo),'Monto o método inválido.');p.pagos.push({id:uid(),pedidoId:p.id,...b,fecha:now()});if(paid(p)===money(sum(p))){p.estado='PAGADO';p.pagadoAt=now()}return touch(p)}
 }
 if(a==='impresoras'){
  if(!id&&method==='get')return printers
  if(!id&&method==='post'){ensure(!printers.some(p=>p.nombre===b.nombre),'Nombre duplicado.',409);const p={id:uid(),tipoConexion:'RED',puerto:9100,anchoPapel:80,copias:1,sonidoAlImprimir:true,activa:true,estadoConexion:'DESCONOCIDO',ultimaVerificacion:null,...b};if(p.esPredeterminada||!printers.some(x=>x.activa&&x.esPredeterminada)){printers.forEach(x=>x.esPredeterminada=false);p.esPredeterminada=true}printers.push(p);return p}
  const p=find(printers,n);if(sub==='verificar')return {trabajoId:queue(p,null,'VERIFICACION')};if(sub==='probar')return {trabajoId:queue(p,null,'PRUEBA')}
  if(method==='delete'){ensure(!p.esPredeterminada&&!cats.some(c=>c.impresoraId===n)&&!jobs.some(l=>l.impresoraId===n),'Impresora asociada o predeterminada.',409);printers.splice(printers.indexOf(p),1);return {message:'Eliminada'}}
  if(b.activa===false&&p.esPredeterminada){const replacement=printers.find(x=>x.id!==n&&x.activa);ensure(replacement,'Debe existir otra impresora activa.');replacement.esPredeterminada=true;p.esPredeterminada=false;b.esPredeterminada=false}if(b.esPredeterminada){ensure(b.activa!==false&&p.activa!==false||b.activa===true,'Impresora inactiva.');printers.forEach(x=>x.esPredeterminada=false)}if((b.ip&&b.ip!==p.ip)||(b.puerto&&b.puerto!==p.puerto)){p.estadoConexion='DESCONOCIDO';p.ultimaVerificacion=null}return Object.assign(p,b)
 }
 if(a==='users'){if(!id&&method==='get')return users;if(!id&&method==='post'){ensure(!users.some(u=>u.email===b.email),'Correo duplicado.',409);const {password,...data}=b,u={id:uid(),...data,isActive:true,createdAt:now()};users.push(u);passwords.set(u.id,password);return u}const u=find(users,n);if(method==='get')return u;if(method==='delete'){ensure(u.id!==user.id,'No puedes eliminar tu cuenta.');users.splice(users.indexOf(u),1);return {message:'Eliminado'}}if(sub){u.isActive=sub==='activate';return u}const {password,...data}=b;if(password)passwords.set(u.id,password);return Object.assign(u,data)}
 if(a==='categorias'){if(!id&&method==='get')return filter(cats,q).map(catView);if(!id&&method==='post'){const c={id:uid(),activo:true,impresoraId:null,createdAt:now(),...b};cats.push(c);return c}const c=find(cats,n);if(method==='get')return catView(c);if(method==='delete'){ensure(!products.some(p=>p.categoriaId===n),'Categoría con productos.',409);cats.splice(cats.indexOf(c),1);return {message:'Eliminada'}}if(sub==='impresora'&&b.impresoraId!=null)ensure(find(printers,b.impresoraId).activa,'Impresora inactiva.');return catView(Object.assign(c,b))}
 if(a==='productos'||a==='combos'){
  const combo=a==='combos';if(!id&&method==='get'){const arr=filter(products.filter(p=>(p.tipoProducto==='COMBO')===combo),q).map(decorate);if(combo)return arr;const page=Number(q.page||1),limit=Number(q.limit||20);return {data:arr.slice((page-1)*limit,page*limit),meta:{page,limit,total:arr.length,totalPages:Math.ceil(arr.length/limit)}}}
  if(!id&&method==='post'){const p=prod(uid(),b.nombre,b.categoriaId,b.precio,b.tipoPrecio||'FIJO');Object.assign(p,b,{tipoProducto:combo?'COMBO':'INDIVIDUAL',precio:b.precio==null?null:String(b.precio)});p.presentaciones=(b.presentaciones||[]).map(x=>({...x,id:uid(),productoId:p.id,activo:x.activo??true,precio:String(x.precio)}));p.componentes=(b.componentes||[]).map(x=>({...x,id:uid(),comboId:p.id}));products.push(p);return decorate(p)}
  const p=find(products,n);if(sub==='presentaciones'){if(method==='get')return p.presentaciones;const x={id:uid(),productoId:n,activo:true,...b,precio:String(b.precio)};p.presentaciones.push(x);return x}if(method==='get')return decorate(p);if(method==='delete'){ensure(!p.presentaciones.length&&!products.some(x=>x.componentes.some(c=>c.productoId===n)),'Producto asociado.',409);products.splice(products.indexOf(p),1);return {message:'Eliminado'}}Object.assign(p,b);if('precio'in b)p.precio=b.precio==null?null:String(b.precio);if(b.componentes)p.componentes=b.componentes.map(x=>({...x,id:uid(),comboId:n}));return decorate(p)
 }
 if(a==='presentaciones'){const p=products.find(p=>p.presentaciones.some(x=>x.id===n));ensure(p,'Presentación no encontrada.',404);const x=find(p.presentaciones,n);if(method==='delete'){p.presentaciones.splice(p.presentaciones.indexOf(x),1);return {message:'Eliminada'}}return Object.assign(x,b,'precio'in b?{precio:String(b.precio)}:{})}
 err(404,'Endpoint no disponible en modo demo.')
}
export async function mockAdapter(config){
 await new Promise(resolve=>setTimeout(resolve,150))
 const method=(config.method||'get').toLowerCase(),b=typeof config.data==='string'?JSON.parse(config.data):config.data||{},q=config.params||{},token=config.headers?.Authorization||config.headers?.get?.('Authorization')||'',user=users.find(u=>`Bearer demo-${u.id}`===token)
 const path=config.url
 if(config.signal?.aborted)throw Object.assign(new Error('Solicitud cancelada'),{code:'ERR_CANCELED'})
 try{const data=dispatch(method,path,b,q,user);return {data:data instanceof Blob?data:copy(data),status:method==='post'?201:200,statusText:'OK',headers:{},config}}
 catch(e){const status=e.status||500;throw {config,response:{status,data:{statusCode:status,message:e.message||'Error de simulación',error:'Demo'},config},message:e.message}}
}
