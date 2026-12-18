import {defineStore} from 'pinia'
import {impresorasApi,impresionApi,agentesApi} from '../services/operacion'
export const useImpresorasStore=defineStore('impresoras',{
 state:()=>({data:[],loading:false,sequence:0,estado:null,agentes:[],estadoSeq:0}),
 actions:{
 async load(arg){const seq=++this.sequence;this.loading=true;try{const data=await impresorasApi.list(arg);if(seq===this.sequence)this.data=data;return data}finally{if(seq===this.sequence)this.loading=false}},
 async loadEstado(signal){const seq=++this.estadoSeq;const data=await impresionApi.estado(signal);if(seq===this.estadoSeq&&!signal?.aborted)this.estado=data;return data},
 async loadAgentes(){const seq=this.sequence;const data=await agentesApi.list();if(seq===this.sequence)this.agentes=data;return data},
 set(data){this.estadoSeq++;this.estado=null;this.agentes=[];this.sequence++;this.loading=false;this.data=data}
 }
})
