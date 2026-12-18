import {hoyLima} from './formato.js'
export const tiposPeriodo=[{id:'dia',label:'Diario',actual:'Hoy'},{id:'semana',label:'Semanal',actual:'Esta semana'},{id:'mes',label:'Mensual',actual:'Este mes'},{id:'anio',label:'Anual',actual:'Este año'},{id:'personalizado',label:'Personalizado',actual:'Hoy'}]
const iso=d=>d.toISOString().slice(0,10)
const calendar=s=>new Date(s+'T00:00:00Z')
export function dias(s,n){const d=calendar(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)}
export function lunes(s){const d=calendar(s);return dias(s,-((d.getUTCDay()+6)%7))}
export function actual(tipo,hoy=hoyLima()){return tipo==='mes'?hoy.slice(0,7):tipo==='anio'?hoy.slice(0,4):tipo==='semana'?lunes(hoy):hoy}
export function valido(s){return typeof s==='string'&&/^[1-9]\d{3}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(+calendar(s))&&iso(calendar(s))===s}
export function normalizar(q={},hoy=hoyLima()){
 const periodo=tiposPeriodo.some(p=>p.id===q.periodo)?q.periodo:'dia'
 if(periodo==='personalizado'){
  const desde=valido(q.desde)&&q.desde<=hoy?q.desde:hoy
  const hasta=valido(q.hasta)&&q.hasta>=desde&&q.hasta<=hoy?q.hasta:desde
  return {periodo,desde,hasta}
 }
 let fecha=typeof q.fecha==='string'?q.fecha:''
 if(periodo==='mes'){if(!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(fecha))fecha=actual(periodo,hoy)}
 else if(periodo==='anio'){if(!/^[1-9]\d{3}$/.test(fecha))fecha=actual(periodo,hoy)}
 else {if(!valido(fecha))fecha=hoy;if(periodo==='semana')fecha=lunes(fecha)}
 if(fecha>actual(periodo,hoy))fecha=actual(periodo,hoy)
 return {periodo,fecha}
}
export function desplazar(p,n){
 if(p.periodo==='personalizado'){const count=Math.round((+calendar(p.hasta)-+calendar(p.desde))/86400000)+1;return {...p,desde:dias(p.desde,count*n),hasta:dias(p.hasta,count*n)}}
 if(p.periodo==='dia'||p.periodo==='semana')return {...p,fecha:dias(p.fecha,n*(p.periodo==='semana'?7:1))}
 if(p.periodo==='anio')return {...p,fecha:String(Number(p.fecha)+n)}
 const d=calendar(p.fecha+'-01');d.setUTCMonth(d.getUTCMonth()+n);return {...p,fecha:iso(d).slice(0,7)}
}
export function limites(p){
 if(p.periodo==='personalizado')return {desde:p.desde,hasta:p.hasta}
 if(p.periodo==='dia')return {desde:p.fecha,hasta:p.fecha}
 if(p.periodo==='semana')return {desde:p.fecha,hasta:dias(p.fecha,6)}
 if(p.periodo==='mes')return {desde:p.fecha+'-01',hasta:dias(desplazar(p,1).fecha+'-01',-1)}
 return {desde:p.fecha+'-01-01',hasta:p.fecha+'-12-31'}
}
