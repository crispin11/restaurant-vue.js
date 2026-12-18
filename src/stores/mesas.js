import {defineStore} from 'pinia'
import {mesasApi} from '../services/operacion'
export const useMesasStore=defineStore('mesas',{
 state:()=>({data:[],loading:false,sequence:0}),
 actions:{
 async load(arg){const seq=++this.sequence;this.loading=true;try{const data=await mesasApi.list(arg);if(seq===this.sequence)this.data=data;return data}finally{if(seq===this.sequence)this.loading=false}},
 set(data){this.sequence++;this.loading=false;this.data=data}
 }
})
