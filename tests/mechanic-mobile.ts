import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import vm from 'node:vm'
import express from 'express'
import {openDatabase} from '../src/main/server/db'
import {createApp} from '../src/main/server'
import {registerMechanicMobile} from '../src/main/server/mechanicMobile'
import {mechanicPageHtml} from '../src/main/server/mechanicPage'
export async function testMechanicMobile(check:(n:string,f:()=>void)=>void,dir:string){
 const upgradeFile=path.join(dir,'mechanic-upgrade.db'),old=openDatabase(upgradeFile)
 old.exec('DROP TABLE mechanic_devices; DELETE FROM schema_migrations WHERE version=48;');old.prepare("INSERT INTO customers(first_name) VALUES ('Preserved during phone upgrade')").run();old.close()
 const upgraded=openDatabase(upgradeFile)
 check('schema48 upgrades an existing store with a pre-migration backup and preserves customer data',()=>{assert.equal((upgraded.prepare('SELECT MAX(version) v FROM schema_migrations').get() as any).v,48);assert.equal((upgraded.prepare('SELECT first_name FROM customers').get() as any).first_name,'Preserved during phone upgrade');assert.equal((upgraded.prepare('SELECT COUNT(*) n FROM mechanic_devices').get() as any).n,0);assert.ok(fs.readdirSync(path.join(dir,'backups')).some(n=>n.startsWith('store-before-v48-')))})
 upgraded.close()
 const file=path.join(dir,'mechanic-mobile.db'),db=openDatabase(file)
 const customer=Number(db.prepare("INSERT INTO customers(first_name,last_name,email,mobile,notes) VALUES ('Phone','Customer','private@example.com','9185551234','PRIVATE CUSTOMER NOTE')").run().lastInsertRowid)
 const unit=Number(db.prepare("INSERT INTO customer_units(customer_id,category,unit_type,brand,model,serial) VALUES (?,'mower','Mower','Brand','Model','SERIAL-1')").run(customer).lastInsertRowid)
 const mechanic=Number(db.prepare("INSERT INTO mechanics(name) VALUES ('Sam')").run().lastInsertRowid),other=Number(db.prepare("INSERT INTO mechanics(name) VALUES ('Other mechanic')").run().lastInsertRowid)
 const make=(assigned:number|null)=>Number(db.prepare('INSERT INTO work_orders(customer_id,unit_id,mechanic_id,problem,diagnosis,internal_notes) VALUES (?,?,?,?,?,?)').run(customer,unit,assigned,"Won't run",'Initial diagnosis','PRIVATE STAFF NOTE').lastInsertRowid)
 const id=make(mechanic),unassigned=make(null),foreign=make(other)
 db.prepare("INSERT INTO work_order_lines(work_order_id,kind,description,unit_price_cents) VALUES (?,'labor','Labor',8500)").run(id)
 const app=createApp(db,{dbFile:file,apiKey:'staff-key',port:0,appVersion:'test'}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r))
 const base=`http://127.0.0.1:${(server.address() as any).port}`
 const call=async(url:string,body?:any,token='',staff=false,extra:Record<string,string>={})=>{const r=await fetch(base+url,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(staff?{'X-Api-Key':'staff-key'}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json() as any}}
 const pair=async(name='Sam phone')=>{const p=await call('/api/mechanic-devices/pair',{mechanicId:mechanic},'',true);assert.equal(p.status,201);const r=await call('/mechanic/api/pair',{code:p.data.code,name});assert.equal(r.status,201);return r.data.token as string}
 try{
 const page=await fetch(base+'/mechanic'),html=await page.text()
 check('mechanic phone page is mobile ready and uses keyboard dictation without storing audio',()=>{new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)![1]);assert.ok(html.includes('viewport'));assert.ok(html.includes('microphone on your phone'));assert.ok(!html.includes('getUserMedia'));assert.equal(page.headers.get('cache-control'),'no-store');assert.ok(page.headers.get('content-security-policy')?.includes("connect-src 'self'"))})
 const unauth=await call('/mechanic/api/workorders'),noStaff=await call('/api/mechanic-devices/pair',{mechanicId:mechanic}),wrongKind=await call('/mechanic/api/workorders',undefined,'staff-key')
 check('phone data and staff pairing administration require their separate credentials',()=>{assert.equal(unauth.status,401);assert.equal(noStaff.status,401);assert.equal(wrongKind.status,401)})
 const pending1=await call('/api/mechanic-devices/pair',{mechanicId:mechanic},'',true),pending2=await call('/api/mechanic-devices/pair',{mechanicId:mechanic},'',true)
 const obsolete=await call('/mechanic/api/pair',{code:pending1.data.code,name:'Old code'}),paired=await call('/mechanic/api/pair',{code:pending2.data.code.toLowerCase(),name:'Sam phone'}),replay=await call('/mechanic/api/pair',{code:pending2.data.code,name:'Replay'})
 const token=paired.data.token
 check('pairing codes are one-use and issuing a new code invalidates the old pending code',()=>{assert.equal(obsolete.status,400);assert.equal(paired.status,201);assert.match(token,/^[a-f0-9]{64}$/);assert.equal(replay.status,400)})
 const stored=db.prepare('SELECT * FROM mechanic_devices').get() as any,admin=await call('/api/mechanic-devices',undefined,'',true)
 check('device secrets are hashed at rest and never returned by staff device listings',()=>{assert.notEqual(stored.token_hash,token);assert.equal(stored.token_hash.length,64);assert.ok(!JSON.stringify(admin.data).includes(token));assert.ok(!JSON.stringify(admin.data).includes('token_hash'))})
 const list=await call('/mechanic/api/workorders',undefined,token),filtered=await call('/mechanic/api/workorders?q=WO-'+String(id).padStart(6,'0'),undefined,token),detail=await call('/mechanic/api/workorders/'+id,undefined,token),denied=await call('/mechanic/api/workorders/'+foreign,undefined,token),general=await call('/api/customers',undefined,token)
 check('phone lookup includes assigned/unassigned jobs and supports the work-order tag number',()=>{assert.deepEqual(list.data.orders.map((w:any)=>w.id).sort((a:number,b:number)=>a-b),[id,unassigned]);assert.deepEqual(filtered.data.orders.map((w:any)=>w.id),[id]);assert.equal(detail.data.serial,'SERIAL-1')})
 check('mechanic access excludes other assignments, customer contact/finance and general POS APIs',()=>{assert.equal(denied.status,403);assert.equal(general.status,401);const output=JSON.stringify(detail.data);for(const secret of ['private@example.com','9185551234','PRIVATE CUSTOMER NOTE','PRIVATE STAFF NOTE','8500','totalCents','token_hash'])assert.ok(!output.includes(secret),secret)})
 const cross=await call('/mechanic/api/workorders',undefined,token,false,{Origin:'https://other-site.example'})
 check('cross-origin requests cannot use the local mechanic service',()=>assert.equal(cross.status,403))
 const body={baseDiagnosis:detail.data.diagnosis,baseWorkDone:detail.data.workDone,diagnosis:'Carburetor clogged',workDone:'Cleaned carburetor and test ran.'}
 const save=await call('/mechanic/api/workorders/'+id+'/notes',{...body,status:'closed',internalNotes:'FORGED',unitPriceCents:1},token),retry=await call('/mechanic/api/workorders/'+id+'/notes',body,token)
 const unchanged=db.prepare('SELECT * FROM work_orders WHERE id=?').get(id) as any
 check('phone saves only diagnosis/work performed and records attributed history exactly once on retry',()=>{assert.equal(save.status,200);assert.equal(retry.status,200);assert.equal(unchanged.problem,"Won't run");assert.equal(unchanged.internal_notes,'PRIVATE STAFF NOTE');assert.equal(unchanged.status,'needs_estimate');assert.equal((db.prepare('SELECT COUNT(*) n FROM work_order_history WHERE work_order_id=?').get(id) as any).n,1);assert.match((db.prepare('SELECT by_name FROM work_order_history WHERE work_order_id=?').get(id) as any).by_name,/Sam.*Sam phone/);assert.equal((db.prepare('SELECT unit_price_cents FROM work_order_lines WHERE work_order_id=?').get(id) as any).unit_price_cents,8500)})
 const stale=await call('/mechanic/api/workorders/'+id+'/notes',{...body,workDone:'Stale overwrite'},token),invalid=await call('/mechanic/api/workorders/'+id+'/notes',{...body,workDone:'x'.repeat(8001)},token)
 check('stale phone edits and oversized notes cannot overwrite saved repair details',()=>{assert.equal(stale.status,409);assert.match(stale.data.error,/Your text is still here/);assert.equal(invalid.status,400);assert.equal((db.prepare('SELECT work_done FROM work_orders WHERE id=?').get(id) as any).work_done,body.workDone)})
 const legacyCounter=await fetch(base+'/api/workorders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','X-Api-Key':'staff-key'},body:JSON.stringify({diagnosis:'Legacy overwrite'})})
 check('older tills must update before writing repair notes when phones are active',()=>assert.equal(legacyCounter.status,409))
 const oldCounter=await fetch(base+'/api/workorders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','X-Api-Key':'staff-key'},body:JSON.stringify({diagnosis:'Old counter notes',expectedRepairNotes:{diagnosis:detail.data.diagnosis,workDone:detail.data.workDone}})})
 check('updated counter clients cannot silently overwrite newer mechanic notes',()=>assert.equal(oldCounter.status,409))
 const counter=await fetch(base+'/api/workorders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','X-Api-Key':'staff-key'},body:JSON.stringify({diagnosis:'Counter correction',expectedRepairNotes:{diagnosis:body.diagnosis,workDone:body.workDone}})})
 const afterCounter=await call('/mechanic/api/workorders/'+id+'/notes',{...body,baseDiagnosis:body.diagnosis,baseWorkDone:body.workDone,workDone:'Phone based on old counter data'},token)
 check('a current counter save succeeds while stale phone edits preserve that correction',()=>{assert.equal(counter.status,200);assert.equal(afterCounter.status,409);assert.equal((db.prepare('SELECT diagnosis FROM work_orders WHERE id=?').get(id) as any).diagnosis,'Counter correction')})
 db.prepare("UPDATE work_orders SET status='closed' WHERE id=?").run(id)
 const closed=await call('/mechanic/api/workorders/'+id+'/notes',{...body,baseDiagnosis:body.diagnosis,baseWorkDone:body.workDone,workDone:'Changed after pickup'},token)
 check('closed or cancelled tickets reject phone note changes',()=>assert.equal(closed.status,409))
 db.prepare('UPDATE work_orders SET mechanic_id=? WHERE id=?').run(other,unassigned)
 const reassigned=await call('/mechanic/api/workorders/'+unassigned,undefined,token)
 check('reassignment immediately removes the former phone permission',()=>assert.equal(reassigned.status,403))
 await call('/api/mechanic-devices/'+stored.id+'/revoke',{},'',true)
 const revoked=await call('/mechanic/api/workorders',undefined,token)
 check('staff can immediately revoke phone access',()=>assert.equal(revoked.status,401))
 const expiring=await pair('Expiry phone');db.prepare("UPDATE mechanic_devices SET expires_at='2000-01-01T00:00:00.000Z' WHERE name='Expiry phone'").run()
 const expired=await call('/mechanic/api/workorders',undefined,expiring);check('expired phone tokens cannot read work orders',()=>assert.equal(expired.status,401))
 const removeToken=await pair('Removed mechanic phone');await call('/api/workorders/mechanics/'+mechanic+'/remove',{},'',true)
 const removed=await call('/mechanic/api/workorders',undefined,removeToken);check('removing a mechanic disables their already-paired phones',()=>assert.equal(removed.status,401));db.prepare('UPDATE mechanics SET active=1 WHERE id=?').run(mechanic)
 const stillRemoved=await call('/mechanic/api/workorders',undefined,removeToken);check('reactivating a mechanic does not revive removed phone credentials',()=>assert.equal(stillRemoved.status,401))
 const disconnectToken=await pair('Disconnect phone');await call('/mechanic/api/disconnect',{},disconnectToken);const disconnected=await call('/mechanic/api/workorders',undefined,disconnectToken);check('disconnect revokes the server token as well as the browser session',()=>assert.equal(disconnected.status,401))
 let limited:any;for(let n=0;n<21;n++){limited=await call('/mechanic/api/pair',{code:'BAD',name:'Invalid'})}check('pairing attempt limits slow code guessing',()=>assert.equal(limited.status,429))
 await testPhoneScript(check)
 // Exercise code expiry with an isolated clock on the same schema.
 let time=1000000;const clockApp=express();clockApp.use(express.json());registerMechanicMobile(clockApp,db,()=>time);const clockServer=clockApp.listen(0,'127.0.0.1');await new Promise<void>(r=>clockServer.once('listening',r))
 try{const url=`http://127.0.0.1:${(clockServer.address() as any).port}`,p=await fetch(url+'/api/mechanic-devices/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mechanicId:mechanic})}),code=await p.json() as any;time+=600001;const e=await fetch(url+'/mechanic/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:code.code,name:'Too late'})});check('unused pairing codes expire after ten minutes',()=>assert.equal(e.status,400))}finally{await new Promise<void>(r=>clockServer.close(()=>r()))}
 }finally{await new Promise<void>(r=>server.close(()=>r()));db.close()}
 const reopened=openDatabase(file);check('paired phone revocation and hashes persist across server restart',()=>{const rows=reopened.prepare('SELECT token_hash,revoked_at FROM mechanic_devices').all() as any[];assert.ok(rows.length>=4);assert.ok(rows.every(r=>r.token_hash.length===64));assert.ok(rows.some(r=>r.revoked_at))});reopened.close()
}
async function testPhoneScript(check:(n:string,f:()=>void)=>void){
 const nodes=new Map<string,any>(),handlers:any={};let fail=true,serverNotes={diagnosis:'Initial',workDone:''};const w={id:1,number:'WO-000001',customerName:'<img src=x>',unitLabel:'Mower',serial:'SN1',stage:'On the Bench',problem:'Will not run',mechanicName:'Sam',closed:false}
 const node=(id:string)=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',hidden:false,disabled:false,readOnly:false,className:'',children:[] as any[],listeners:{} as any,addEventListener(k:string,f:any){this.listeners[k]=f},appendChild(c:any){this.children.push(c)}});return nodes.get(id)}
 const storage=new Map([['diamondpos-mechanic-token','test-token']]);const posts:any[]=[]
 const context={document:{getElementById:node,createElement(){return {className:'',textContent:'',listeners:{} as any,addEventListener(k:string,f:any){this.listeners[k]=f}}}},localStorage:{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v),removeItem:(k:string)=>storage.delete(k)},window:{addEventListener:(k:string,f:any)=>handlers[k]=f},confirm:()=>true,encodeURIComponent,fetch:async(url:string,options:any)=>{const body=options.body?JSON.parse(options.body):null;if(body)posts.push(body);if(url.endsWith('/notes')){if(fail)return {ok:false,json:async()=>({error:'Notes changed. Your text is still here.'})};serverNotes={diagnosis:body.diagnosis,workDone:body.workDone}}return {ok:true,json:async()=>url.includes('?q=')?{mechanicName:'Sam',orders:[w]}:{...w,...serverNotes}}}}
 vm.runInNewContext(mechanicPageHtml.match(/<script>([\s\S]*?)<\/script>/)![1],context)
 const flush=async()=>{await new Promise<void>(r=>setImmediate(r));await new Promise<void>(r=>setImmediate(r))};await flush();node('orders').children[0].listeners.click();await flush()
 check('phone script opens a ticket with plain text details and editable repair fields',()=>{assert.equal(node('editor').hidden,false);assert.equal(node('title').textContent,'WO-000001 · <img src=x>');assert.equal(node('diagnosis').value,'Initial')})
 node('diagnosis').value='Dictated diagnosis';node('workDone').value='Replaced fuel line';node('workDone').listeners.input();let prevented=false;handlers.beforeunload({preventDefault(){prevented=true}})
 node('notesForm').listeners.submit({preventDefault(){}});await flush()
 check('failed/conflicting phone save preserves dictated text and warns before leaving',()=>{assert.ok(prevented);assert.equal(node('diagnosis').value,'Dictated diagnosis');assert.equal(node('workDone').value,'Replaced fuel line');assert.match(node('message').textContent,/Your text is still here/);assert.equal(posts[0].baseDiagnosis,'Initial');assert.equal(node('save').disabled,false)})
 fail=false;node('notesForm').listeners.submit({preventDefault(){}});await flush();prevented=false;handlers.beforeunload({preventDefault(){prevented=true}})
 check('successful phone save updates the baseline and clears unsaved state only after confirmation',()=>{assert.equal(node('workDone').value,'Replaced fuel line');assert.equal(node('saveState').textContent,'Saved notes loaded');assert.equal(prevented,false);assert.match(node('message').textContent,/saved to the POS/)})
}
