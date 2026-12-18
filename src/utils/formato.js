const money = new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN',minimumFractionDigits:2,maximumFractionDigits:2})
const number = new Intl.NumberFormat('es-PE',{maximumFractionDigits:2})
const percentage = new Intl.NumberFormat('es-PE',{maximumFractionDigits:1})
const dateFmt = new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',day:'2-digit',month:'2-digit',year:'numeric'})
const timeFmt = new Intl.DateTimeFormat('es-PE',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const isoFmt = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'})
export const finito = v => v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))
export const soles = v => finito(v)?money.format(Number(v)):'Consultar precio'
export const monto = v => finito(v)?soles(v):'—'
export const numero = v => finito(v)?number.format(Number(v)):'—'
export const pct = v => finito(v)?`${percentage.format(Number(v))}%`:'—'
export function instante(v) {
 if(v instanceof Date)return v
 if(v==null||v==='')return new Date(NaN)
 const s=String(v).trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:)/,'$1T$2')
 // Fechas de calendario sin zona se interpretan en Lima, no en el navegador.
 return new Date(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+'T00:00:00-05:00':/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(s)?s+'-05:00':/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)?s:'invalid')
}
export const fechaCorta = v => {const d=instante(v);return Number.isFinite(+d)?dateFmt.format(d):'—'}
export const hora = v => {const d=instante(v);return Number.isFinite(+d)?timeFmt.format(d):'—'}
export const fecha = v => {const d=instante(v);return Number.isFinite(+d)?`${dateFmt.format(d)} ${timeFmt.format(d)}`:'—'}
export const hoyLima = (d=new Date()) => {const p=Object.fromEntries(isoFmt.formatToParts(d).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`}
export const metodo = v => ({EFECTIVO:'Efectivo',TARJETA:'Tarjeta',YAPE_PLIN:'Yape / Plin'})[v]||v||'—'
