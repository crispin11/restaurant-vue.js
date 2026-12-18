import Mapa from '../views/operacion/MapaMesas.vue'
import Form from '../views/operacion/PedidoForm.vue'
import Detalle from '../views/operacion/PedidoDetalle.vue'
import Cobrar from '../views/operacion/CobrarPedido.vue'
import Pedidos from '../views/admin/Pedidos.vue'
import Mesas from '../views/admin/Mesas.vue'
import Impresoras from '../views/admin/Impresoras.vue'
export const rutasOperacion=[
 {path:'mesas',name:'mapa-mesas',component:Mapa,meta:{title:'Mapa de mesas'}},
 {path:'pedidos',name:'pedidos',component:Pedidos,meta:{title:'Pedidos'}},
 {path:'pedidos/nuevo',name:'pedido-nuevo',component:Form,meta:{title:'Nuevo pedido'}},
 {path:'pedidos/:id/editar',name:'pedido-editar',component:Form,meta:{title:'Editar pedido'}},
 {path:'pedidos/:id',name:'pedido-detalle',component:Detalle,meta:{title:'Detalle del pedido'}},
 {path:'pedidos/:id/cobrar',name:'pedido-cobrar',component:Cobrar,meta:{title:'Dividir y cobrar'}},
 {path:'admin/pedidos',name:'admin-pedidos',redirect:{name:'pedidos'},meta:{role:'ADMIN'}},
 {path:'admin/mesas',name:'admin-mesas',component:Mesas,meta:{title:'Administrar mesas',role:'ADMIN'}},
 {path:'impresoras',alias:'admin/impresoras',name:'admin-impresoras',component:Impresoras,meta:{title:'Impresoras',role:'ADMIN'}}
]
