import assert from 'node:assert/strict'
import path from 'node:path'
import crypto from 'node:crypto'
import {openDatabase} from '../src/main/server/db'
import {createApp} from '../src/main/server'
import {staffIntakeDraft,saveStaffIntake} from '../src/main/server/staffIntake'
import {saveIntakeSettings,intakeSettings,workOrderIntakes} from '../src/main/server/repairIntake'
import {intakeIssueText} from '../src/shared/repairIntake'
export async function testStaffIntake(check:(n:string,f:()=>void)=>void,dir:string){
 const file=path.join(dir,'staff-intake.db'),db=openDatabase(file)
 const customer=Number(db.prepare("INSERT INTO customers(first_name) VALUES ('Staff test')").run().lastInsertRowid)
 const unit=Number(db.prepare("INSERT INTO customer_units(customer_id,category,unit_type,brand,model) VALUES (?,'mower','Mower','Test','Model')").run(customer).lastInsertRowid)
 const id=Number(db.prepare("INSERT INTO work_orders(customer_id,unit_id,problem) VALUES (?,?,'Staff complaint')").run(customer,unit).lastInsertRowid)
 const settings=intakeSettings(db);settings.mower=[{id:'run',label:'Does it run?',type:'yesno',required:true,choices:[],endOn:['No']},{id:'detail',label:'Describe issue',type:'text',required:true,choices:[],showWhen:{questionId:'run',answer:'Yes'}}];saveIntakeSettings(db,settings)
 const app=createApp(db,{dbFile:file,apiKey:'staff-test',port:0,appVersion:'test'}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r))
 const base=`http://127.0.0.1:${(server.address() as any).port}`
 try{
 const denied=await fetch(base+`/api/workorders/${id}/staff-intake`)
 check('staff intake endpoints require paired staff access',()=>assert.equal(denied.status,401))
 const draft=staffIntakeDraft(db,id),request={revision:draft.revision,requestId:crypto.randomUUID(),answers:{run:'No'},by:'Till 2'}
 check('staff intake uses the unit category and rejects missing required answers without writing',()=>{assert.equal(draft.category,'mower');assert.throws(()=>saveStaffIntake(db,id,{...request,answers:{}}),/Please answer/);assert.equal(workOrderIntakes(db,id).length,0)})
 db.prepare("INSERT INTO kiosks(name,till_name,token) VALUES ('Staff kiosk','Staff till','staff-token')").run()
 const abort=new AbortController(),stream=await fetch(base+'/kiosk/api/events?intake=2&review=2&token=staff-token',{signal:abort.signal}),reader=stream.body!.getReader();await reader.read()
 try{const started=await fetch(base+`/api/workorders/${id}/intake-kiosk`,{method:'POST',headers:{'Content-Type':'application/json','X-Api-Key':'staff-test'},body:JSON.stringify({tillName:'Staff till'})}),session=await started.json() as any
 check('active kiosk questions cannot be overwritten by a staff form',()=>{assert.equal(started.status,201);assert.throws(()=>saveStaffIntake(db,id,request),/Cancel the active kiosk/);assert.equal(workOrderIntakes(db,id).length,0)})
 await fetch(base+`/api/kiosk-sessions/${session.id}/cancel`,{method:'POST',headers:{'Content-Type':'application/json','X-Api-Key':'staff-test'},body:'{}'})
 }finally{abort.abort();await reader.cancel().catch(()=>{})}
 const response=await fetch(base+`/api/workorders/${id}/staff-intake`,{method:'POST',headers:{'Content-Type':'application/json','X-Api-Key':'staff-test'},body:JSON.stringify(request)}),saved=await response.json() as any
 const first=workOrderIntakes(db,id)[0]
 check('staff can save a conditional intake with audit and printable reported issue',()=>{assert.equal(response.status,200);assert.equal(saved.id,id);assert.equal(first.questions.length,1);assert.match(saved.problem,/Staff complaint/);assert.ok(saved.problem.includes(intakeIssueText(first)));assert.equal((db.prepare('SELECT by_name FROM work_order_history WHERE work_order_id=? ORDER BY id DESC LIMIT 1').get(id) as any).by_name,'Till 2')})
 check('retrying the same save is idempotent and a changed replay is rejected',()=>{saveStaffIntake(db,id,request);assert.equal(workOrderIntakes(db,id).length,1);assert.throws(()=>saveStaffIntake(db,id,{...request,answers:{run:'Yes'}}),/already been used/)})
 check('concurrent corrections cannot overwrite newer intake answers',()=>assert.throws(()=>saveStaffIntake(db,id,{...request,requestId:crypto.randomUUID()}),/changed/))
 const edit=staffIntakeDraft(db,id);saveStaffIntake(db,id,{revision:edit.revision,requestId:crypto.randomUUID(),answers:{run:'Yes',detail:'Runs rough'},by:'Till 1'})
 const all=workOrderIntakes(db,id),problem=(db.prepare('SELECT problem FROM work_orders WHERE id=?').get(id) as any).problem
 check('editing No to Yes restores configured follow-ups and retains the previous submission',()=>{assert.equal(edit.questions.length,2);assert.equal(all.length,2);assert.equal(all[0].answers.detail,'Runs rough');assert.equal(all[1].answers.run,'No');assert.ok(problem.includes('Staff complaint'));assert.ok(!problem.includes(intakeIssueText(first)));assert.ok(problem.includes(intakeIssueText(all[0])))})
 const stale=staffIntakeDraft(db,id);db.prepare("UPDATE customer_units SET model='Changed' WHERE id=?").run(unit)
 check('equipment changes invalidate an open staff intake form',()=>assert.throws(()=>saveStaffIntake(db,id,{revision:stale.revision,requestId:crypto.randomUUID(),answers:{run:'No'}}),/changed/))
 db.prepare("UPDATE work_orders SET status='closed' WHERE id=?").run(id)
 check('closed work orders reject staff intake edits',()=>assert.throws(()=>staffIntakeDraft(db,id),/Closed/))
 }finally{await new Promise<void>(r=>server.close(()=>r()));db.close()}
}
