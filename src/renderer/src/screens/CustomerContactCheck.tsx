import {useState} from 'react'
import {createPortal} from 'react-dom'
import {customerDisplayName,type Customer} from '../../../shared/types'
import CustomerEditor from './CustomerEditor'
import KioskSignup from './KioskSignup'

/** Mount with customer ID as the key: one reminder per selection, not per rerender. */
export default function CustomerContactCheck({customer,tillName,onUpdated}:{customer:Customer;tillName:string;onUpdated:(c:Customer)=>void}){
 const [mode,setMode]=useState<'prompt'|'edit'|'kiosk'|'dismissed'>('prompt')
 const missing=[!customer.mobile?.trim()?'mobile phone number':'',!customer.email?.trim()?'email address':''].filter(Boolean)
 if(mode==='dismissed'||!missing.length)return null
 let content
 if(mode==='edit')content=<CustomerEditor customerId={customer.id} single onSaved={onUpdated} onClose={()=>setMode('prompt')}/>
 else if(mode==='kiosk')content=<KioskSignup tillName={tillName} customerId={customer.id} onDone={c=>{onUpdated(c);setMode('dismissed')}} onClose={()=>setMode('prompt')}/>
 else content=<div className="modal-backdrop unit-editor-backdrop"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="contact-check-title"><h2 id="contact-check-title">Customer contact information missing</h2><p><b>{customerDisplayName(customer)}</b> is missing {missing.join(' and ')}.</p><p>Ask the customer for the missing details. Enter them here or send their information to the kiosk to complete.</p><div className="row gap"><button type="button" className="primary" autoFocus onClick={()=>setMode('edit')}>Enter details</button><button type="button" onClick={()=>setMode('kiosk')}>Send to kiosk</button></div><button type="button" onClick={()=>setMode('dismissed')}>Continue for now</button></div></div>
 return createPortal(<div className="customer-contact-layer" onKeyDown={e=>e.stopPropagation()}>{content}</div>,document.body)
}
