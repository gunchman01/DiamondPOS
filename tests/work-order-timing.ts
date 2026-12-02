import assert from 'node:assert/strict'
import path from 'node:path'
import {openDatabase} from '../src/main/server/db'
import {workOrderClosedAt} from '../src/main/server/workOrderTiming'
import {inShopAge} from '../src/shared/workOrderTiming'
import {createApp,readSettings} from '../src/main/server'
import {loadWorkOrder} from '../src/main/server/workorders'
export async function testWorkOrderTiming(check:(n:string,f:()=>void)=>void,dir:string){
 const file=path.join(dir,'work-order-timing.db'),db=openDatabase(file)
 const customer=Number(db.prepare("INSERT INTO customers(first_name) VALUES ('Timing customer')").run().lastInsertRowid)
 const unit=Number(db.prepare("INSERT INTO customer_units(customer_id,unit_type,brand) VALUES (?,'Mower','Test')").run(customer).lastInsertRowid)
 const id=Number(db.prepare("INSERT INTO work_orders(customer_id,unit_id,status,created_at,updated_at) VALUES (?,?,'closed','2026-11-10 12:00:00','2026-12-02 12:00:00')").run(customer,unit).lastInsertRowid)
 db.prepare("INSERT INTO work_order_history(work_order_id,status,note,at) VALUES (?,'closed','Picked up','2026-11-12 12:00:00')").run(id)
 const closed={createdAt:'2026-11-10T12:00:00Z',status:'closed' as const,closedAt:workOrderClosedAt(db,id)}
 try{
 check('in-shop duration freezes at pickup rather than today or a later note edit',()=>{assert.equal(closed.closedAt,'2026-11-12T12:00:00.000Z');for(const now of ['2026-11-12T14:00:00Z','2026-12-02T14:00:00Z','2027-01-01T00:00:00Z'])assert.equal(inShopAge(closed,Date.parse(now)),'2 days');assert.equal(loadWorkOrder(db,id,readSettings(db).taxRate)!.closedAt,closed.closedAt)})
 check('open and ready-for-pickup tickets continue counting until the unit leaves',()=>{assert.equal(inShopAge({...closed,status:'ready_pickup'},Date.parse('2026-11-15T12:00:00Z')),'5 days');assert.equal(inShopAge({...closed,status:'approved'},Date.parse('2026-11-10T14:00:00Z')),'today')})
 check('short closed stays and missing/invalid historical timestamps do not keep aging',()=>{assert.equal(inShopAge({...closed,closedAt:'2026-11-10T16:00:00Z'}),'Less than 1 day');assert.equal(inShopAge({...closed,closedAt:null}),'—');assert.equal(inShopAge({...closed,closedAt:'invalid'}),'—');assert.equal(inShopAge({...closed,closedAt:'2026-11-09T12:00:00Z'}),'—')})
 db.prepare("UPDATE work_orders SET status='approved' WHERE id=?").run(id)
 check('reopened tickets do not use a previous pickup timestamp',()=>assert.equal(workOrderClosedAt(db,id),null))
 db.prepare("UPDATE work_orders SET status='closed' WHERE id=?").run(id);db.prepare("INSERT INTO work_order_history(work_order_id,status,note,at) VALUES (?,'closed','Picked up again','2026-11-20 12:00:00')").run(id)
 check('latest pickup event is used after a reopen and second pickup',()=>assert.equal(workOrderClosedAt(db,id),'2026-11-20T12:00:00.000Z'))
 const missing=Number(db.prepare("INSERT INTO work_orders(customer_id,unit_id,status) VALUES (?,?,'closed')").run(customer,unit).lastInsertRowid)
 check('older closed tickets without a recorded closing event remain unknown instead of guessing from updated_at',()=>assert.equal(workOrderClosedAt(db,missing),null))
 db.prepare("INSERT INTO work_order_cancellations(work_order_id,reason,by_name,cancelled_at,fee_status,fee_cents,stock_json) VALUES (?,'Cancelled','Staff','2026-11-16T12:00:00.000Z','none',0,'[]')").run(id)
 check('cancelled tickets stop at their cancellation audit timestamp',()=>assert.equal(workOrderClosedAt(db,id),'2026-11-16T12:00:00.000Z'))
 const app=createApp(db,{dbFile:file,apiKey:'timing-test',port:0,appVersion:'0.3.78'}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r))
 try{const base=`http://127.0.0.1:${(server.address() as any).port}`,res=await fetch(base+'/api/workorders?status=all',{headers:{'X-Api-Key':'timing-test'}}),rows=await res.json();check('work-order list API supplies the same fixed stop time used by ticket details',()=>{assert.equal(res.status,200);assert.equal(rows.find((w:any)=>w.id===id).closedAt,workOrderClosedAt(db,id));assert.equal(rows.find((w:any)=>w.id===missing).closedAt,null)})}finally{await new Promise<void>(r=>server.close(()=>r()))}
 }finally{db.close()}
}
