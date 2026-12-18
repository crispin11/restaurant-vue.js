import {defineStore} from 'pinia'
import {pedidosApi} from '../services/operacion'
export const usePedidoActualStore=defineStore('pedidoActual',{
 state:()=>({data:null,loading:false,sequence:0}),
 actions:{
 async load(arg){const seq=++this.sequence;this.loading=true;try{const data=await pedidosApi.detail(arg);if(seq===this.sequence)this.data=data;return data}finally{if(seq===this.sequence)this.loading=false}},
 async refrescarImpresiones(id,signal){const seq=this.sequence;const data=await pedidosApi.detail(id,signal);if(seq===this.sequence&&this.data?.id===Number(id)&&!signal?.aborted){this.data={...this.data,impresiones:data.impresiones||[],items:this.data.items.map(i=>({...i,enviado:data.items?.find(x=>x.id===i.id)?.enviado??i.enviado}))}}return data},
 set(data){this.sequence++;this.loading=false;this.data=data}
 }
})
