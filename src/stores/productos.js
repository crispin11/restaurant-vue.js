import {defineStore} from 'pinia'
import {productosApi} from '../services/operacion'
export const useProductosStore=defineStore('productos',{
 state:()=>({data:[],loading:false,sequence:0}),
 actions:{
 async load(arg){const seq=++this.sequence;this.loading=true;try{const data=await productosApi.carta(arg);if(seq===this.sequence)this.data=data;return data}finally{if(seq===this.sequence)this.loading=false}},
 set(data){this.sequence++;this.loading=false;this.data=data}
 }
})
