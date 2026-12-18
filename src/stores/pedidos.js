import {defineStore} from 'pinia'
import {pedidosApi} from '../services/operacion'
export const usePedidosStore=defineStore('pedidos',{
 state:()=>({data:{data:[],total:0},loading:false,sequence:0}),
 actions:{
 async load(arg){const seq=++this.sequence;this.loading=true;try{const data=await pedidosApi.list(arg);if(seq===this.sequence)this.data=data;return data}finally{if(seq===this.sequence)this.loading=false}},
 set(data){this.sequence++;this.loading=false;this.data=data}
 }
})
