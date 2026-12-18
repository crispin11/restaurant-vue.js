<script setup>
import {computed,ref,onMounted,onBeforeUnmount} from 'vue'
import {Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler} from 'chart.js'
import {Line,Bar,Doughnut} from 'vue-chartjs'
import {monto} from '../../utils/formato'
ChartJS.register(CategoryScale,LinearScale,PointElement,LineElement,BarElement,ArcElement,Tooltip,Legend,Filler)
const props=defineProps({tipo:{type:String,default:'bar'},labels:{type:Array,default:()=>[]},series:{type:Array,default:()=>[]},horizontal:Boolean,moneda:{type:Boolean,default:true},altura:{type:Number,default:270}})
const chartRef=ref(null)
function beforePrint(){const chart=chartRef.value?.chart;if(chart){chart.resize(Math.min(650,chart.canvas.parentElement?.clientWidth||650),190)}}
function afterPrint(){chartRef.value?.chart?.resize()}
onMounted(()=>{window.addEventListener('beforeprint',beforePrint);window.addEventListener('afterprint',afterPrint)})
onBeforeUnmount(()=>{window.removeEventListener('beforeprint',beforePrint);window.removeEventListener('afterprint',afterPrint)})
const component=computed(()=>({line:Line,bar:Bar,doughnut:Doughnut})[props.tipo]||Bar)
const colors=['#087E8B','#F4A340','#123B5D','#74B9C0','#64748b','#A78BFA']
const data=computed(()=>({labels:props.labels,datasets:props.series.map((s,i)=>({label:s.label,data:s.data.map(v=>v==null||!Number.isFinite(Number(v))?null:Number(v)),backgroundColor:s.colors|| (props.tipo==='doughnut'?colors:colors[i%colors.length]),borderColor:colors[i%colors.length],borderWidth:props.tipo==='line'?2:0,pointRadius:2,tension:.25,borderRadius:5,...(s.dashed?{borderDash:[5,5]}:{})}))}))
const options=computed(()=>({responsive:true,maintainAspectRatio:false,animation:false,indexAxis:props.horizontal?'y':'x',plugins:{legend:{display:props.tipo!=='doughnut'&&props.series.length>1,position:'bottom'},tooltip:{callbacks:{label:c=>`${c.dataset.label||''}: ${props.moneda?monto(c.raw):c.raw??'—'}`}}},...(props.tipo==='doughnut'?{cutout:'68%'}:{scales:{[props.horizontal?'x':'y']:{beginAtZero:true,ticks:{callback:v=>props.moneda?monto(v):v}},[props.horizontal?'y':'x']:{ticks:{autoSkip:true,maxRotation:0}}}})}))
</script>
<template><div class="chart-wrap relative min-w-0" :style="{height:altura+'px'}"><component ref="chartRef" :is="component" v-if="labels.length" :data="data" :options="options" role="img" :aria-label="series.map(s=>s.label).join(' / ')"/><p v-else class="muted text-center py-12">Sin datos para mostrar.</p></div></template>
