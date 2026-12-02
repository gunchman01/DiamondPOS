import type {WoStatus} from './workorders'
export function inShopAge(wo:{createdAt:string;status:WoStatus;closedAt?:string|null},now=Date.now()):string{
 const start=Date.parse(wo.createdAt),end=wo.status==='closed'?(wo.closedAt?Date.parse(wo.closedAt):NaN):now
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return '—'
 const days=Math.floor((end-start)/86400000)
 return days===0?(wo.status==='closed'?'Less than 1 day':'today'):`${days} day${days===1?'':'s'}`
}
