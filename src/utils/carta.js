import { api, errorMessage } from './api'
import { ref, watch, onBeforeUnmount } from 'vue'

export const tipos = { FIJO: 'Precio fijo', VARIABLE: 'Precio variable', POR_PRESENTACION: 'Por presentación' }
export {soles} from './formato'
export function money(p, optional = false) {
 if (p === '' || p == null) { if (optional) return null; throw new Error('Ingresa un precio.') }
 if (!/^\d+(\.\d{1,2})?$/.test(String(p)) || !Number.isFinite(Number(p))) throw new Error('Ingresa un precio no negativo, con máximo dos decimales.')
 return Number(p)
}
export function required(value, label) {
 const result = String(value ?? '').trim()
 if (!result) throw new Error(`Ingresa ${label}.`)
 return result
}
export function params(obj) { return Object.fromEntries(Object.entries(obj).filter(([,v]) => v !== '' && v != null)) }
export async function allProducts() {
 let page=1, items=[], totalPages=1
 do {
  const {data} = await api.get('/productos',{params:{page,limit:100}})
  items.push(...data.data); totalPages=data.meta.totalPages; page++
 } while(page<=totalPages)
 return items
}
export function useFeedback() {
 const busy=ref(false), error=ref(''), notice=ref('')
 async function run(fn, message='') {
  if (busy.value) return false
  busy.value=true; error.value=''; notice.value=''
  try { await fn(); notice.value=message; return true }
  catch(e) { error.value=errorMessage(e); return false }
  finally {busy.value=false}
 }
 return {busy,error,notice,run}
}
export function useListing(request) {
 const loading=ref(false), loadError=ref(''); let sequence=0
 async function load() {
  const id=++sequence; loading.value=true; loadError.value=''
  try { const apply=await request(); if(id===sequence) apply() }
  catch(e) { if(id===sequence) loadError.value=errorMessage(e) }
  finally { if(id===sequence) loading.value=false }
 }
 onBeforeUnmount(()=>{sequence++})
 return {loading,loadError,load}
}
export function watchSearch(sources, callback) {
 let timer
 watch(sources,()=>{clearTimeout(timer);timer=setTimeout(callback,250)})
 onBeforeUnmount(()=>clearTimeout(timer))
}
