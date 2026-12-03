import crypto from 'node:crypto'
import type express from 'express'
import type {DB} from './db'
import {customerDisplayName} from '../../shared/types'
import {stage} from '../../shared/workorders'
import type {MobileWorkOrder} from '../../shared/mechanicMobile'
import {mechanicPageHtml} from './mechanicPage'
const hash=(s:string)=>crypto.createHash('sha256').update(s).digest('hex')
class PhoneError extends Error{constructor(public status:number,message:string){super(message)}}
export function registerMechanicMobile(app:express.Express,db:DB,now=Date.now){
 const pending=new Map<string,{mechanicId:number;expires:number}>(),attempts=new Map<string,{count:number;until:number}>()
 const wrap=(fn:(req:express.Request,res:express.Response)=>unknown)=>(req:express.Request,res:express.Response)=>{try{fn(req,res)}catch(e){res.status(e instanceof PhoneError?e.status:400).json({error:(e as Error).message})}}
 const activeMechanic=(id:number)=>db.prepare('SELECT id,name FROM mechanics WHERE id=? AND active=1').get(id) as {id:number;name:string}|undefined
 const device=(req:express.Request)=>{
  const token=req.header('Authorization')?.replace(/^Bearer /,'')??''
  if(!/^[a-f0-9]{64}$/.test(token))throw new PhoneError(401,'Pair this phone from Work Order Settings first.')
  const d=db.prepare('SELECT d.*,m.name mechanic_name FROM mechanic_devices d JOIN mechanics m ON m.id=d.mechanic_id WHERE d.token_hash=? AND d.revoked_at IS NULL AND m.active=1 AND d.expires_at>?').get(hash(token),new Date(now()).toISOString()) as any
  if(!d)throw new PhoneError(401,'Phone access expired or was removed. Ask the counter to pair it again.')
  db.prepare('UPDATE mechanic_devices SET last_seen_at=? WHERE id=?').run(new Date(now()).toISOString(),d.id)
  return d
 }
 const load=(id:number,d:any):MobileWorkOrder=>{
  const w=db.prepare(`SELECT w.id,w.status,w.mechanic_id,w.problem,w.diagnosis,w.work_done,EXISTS(SELECT 1 FROM work_order_cancellations x WHERE x.work_order_id=w.id) cancelled,c.first_name,c.last_name,c.company,c.track_as_company,u.brand,u.model,u.unit_type,u.serial,m.name mechanic_name FROM work_orders w JOIN customers c ON c.id=w.customer_id JOIN customer_units u ON u.id=w.unit_id LEFT JOIN mechanics m ON m.id=w.mechanic_id WHERE w.id=?`).get(id) as any
  if(!w)throw new PhoneError(404,'Work order not found.')
  if(w.mechanic_id!==null&&w.mechanic_id!==d.mechanic_id)throw new PhoneError(403,'This work order is assigned to another mechanic. Ask the counter to reassign it.')
  return {id:w.id,number:'WO-'+String(w.id).padStart(6,'0'),customerName:customerDisplayName({firstName:w.first_name,lastName:w.last_name,company:w.company,trackAsCompany:!!w.track_as_company}),unitLabel:[w.brand,w.model,w.unit_type].filter(Boolean).join(' '),serial:w.serial??'',stage:w.cancelled?'Cancelled':stage(w.status).label,mechanicName:w.mechanic_name,problem:w.problem,diagnosis:w.diagnosis,workDone:w.work_done,closed:w.status==='closed'}
 }
 app.get('/mechanic',(_req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");res.end(mechanicPageHtml)})
 app.get('/api/mechanic-devices',wrap((_req,res)=>res.json(db.prepare('SELECT d.id,d.name,m.name mechanicName,d.created_at createdAt,d.last_seen_at lastSeenAt,d.expires_at expiresAt,d.revoked_at revokedAt FROM mechanic_devices d JOIN mechanics m ON m.id=d.mechanic_id ORDER BY d.id DESC').all())))
 app.post('/api/mechanic-devices/pair',wrap((req,res)=>{
  const id=Number(req.body?.mechanicId);if(!Number.isSafeInteger(id)||!activeMechanic(id))throw new PhoneError(400,'Choose an active mechanic first.')
  for(const [key,p]of pending)if(p.expires<=now()||p.mechanicId===id)pending.delete(key)
  if(pending.size>=50)throw new PhoneError(429,'Too many pending phone codes. Wait for them to expire.')
  const code=crypto.randomBytes(5).toString('hex').toUpperCase(),expires=now()+10*60*1000;pending.set(hash(code),{mechanicId:id,expires});res.status(201).json({code,expiresAt:new Date(expires).toISOString()})
 }))
 app.post('/api/mechanic-devices/:id/revoke',wrap((req,res)=>{db.prepare('UPDATE mechanic_devices SET revoked_at=? WHERE id=?').run(new Date(now()).toISOString(),Number(req.params.id));res.json({ok:true})}))
 app.post('/mechanic/api/pair',wrap((req,res)=>{
  const ip=req.ip??'unknown';for(const [key,a]of attempts)if(a.until<=now())attempts.delete(key)
  if(attempts.size>1000)throw new PhoneError(429,'Pairing is busy. Try again later.')
  const a=attempts.get(ip)??{count:0,until:now()+10*60*1000};attempts.set(ip,a);if(++a.count>20)throw new PhoneError(429,'Too many pairing attempts. Wait ten minutes.')
  const key=hash(String(req.body?.code??'').trim().toUpperCase()),p=pending.get(key)
  if(!p||p.expires<=now()||!activeMechanic(p.mechanicId)){pending.delete(key);throw new PhoneError(400,'Invalid or expired pairing code. Ask the counter for a new code.')}
  const name=String(req.body?.name??'').trim();if(!name||name.length>60)throw new PhoneError(400,'Enter a phone name up to 60 characters.')
  const token=crypto.randomBytes(32).toString('hex'),expiresAt=new Date(now()+90*86400000).toISOString()
  db.prepare('INSERT INTO mechanic_devices(mechanic_id,name,token_hash,created_at,expires_at) VALUES (?,?,?,?,?)').run(p.mechanicId,name,hash(token),new Date(now()).toISOString(),expiresAt);pending.delete(key)
  res.status(201).json({token,mechanicName:activeMechanic(p.mechanicId)!.name,expiresAt})
 }))
 app.post('/mechanic/api/disconnect',wrap((req,res)=>{const d=device(req);db.prepare('UPDATE mechanic_devices SET revoked_at=? WHERE id=?').run(new Date(now()).toISOString(),d.id);res.json({ok:true})}))
 app.get('/mechanic/api/workorders',wrap((req,res)=>{
  const d=device(req),q=String(req.query.q??'').trim().slice(0,100),number=Number(q.replace(/^WO-?/i,''))
  const rows=db.prepare(`SELECT w.id FROM work_orders w JOIN customers c ON c.id=w.customer_id JOIN customer_units u ON u.id=w.unit_id WHERE w.status<>'closed' AND (w.mechanic_id=? OR w.mechanic_id IS NULL) AND (?='' OR w.id=? OR c.first_name LIKE ? OR c.last_name LIKE ? OR u.serial LIKE ? OR u.model LIKE ?) ORDER BY w.id DESC LIMIT 100`).all(d.mechanic_id,q,number||-1,...Array(4).fill('%'+q+'%')) as {id:number}[]
  res.json({mechanicName:d.mechanic_name,orders:rows.map(w=>{const {problem,diagnosis,workDone,...summary}=load(w.id,d);return summary})})
 }))
 app.get('/mechanic/api/workorders/:id',wrap((req,res)=>res.json(load(Number(req.params.id),device(req)))))
 app.post('/mechanic/api/workorders/:id/notes',wrap((req,res)=>{
  const d=device(req),id=Number(req.params.id),b=req.body??{}
  if(['diagnosis','workDone','baseDiagnosis','baseWorkDone'].some(k=>typeof b[k]!=='string'||b[k].length>8000))throw new PhoneError(400,'Keep each repair notes field under 8,000 characters.')
  db.transaction(()=>{
   const w=load(id,d);if(w.closed)throw new PhoneError(409,'This ticket is closed or cancelled; notes cannot be changed from a phone.')
   if(w.diagnosis===b.diagnosis&&w.workDone===b.workDone)return
   if(w.diagnosis!==b.baseDiagnosis||w.workDone!==b.baseWorkDone)throw new PhoneError(409,'Notes changed at another station. Your text is still here. Copy your edits, reload the saved notes, and combine them before saving.')
   db.prepare("UPDATE work_orders SET diagnosis=?,work_done=?,updated_at=datetime('now') WHERE id=?").run(b.diagnosis,b.workDone,id)
   db.prepare('INSERT INTO work_order_history(work_order_id,note,by_name) VALUES (?,?,?)').run(id,'Diagnosis / work performed updated from paired mechanic phone.',d.mechanic_name+' · '+d.name)
  })();res.json(load(id,d))
 }))
}
