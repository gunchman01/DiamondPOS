import crypto from 'node:crypto'
import type {DB} from './db'
import {ValidationError} from './products'
import {intakeSettings,intakeAnswers,workOrderIntakes,withLatestIntakeIssue} from './repairIntake'
import {intakeBranch,intakeIssueText} from '../../shared/repairIntake'
import {hasWorkOrderKioskSession} from './kiosk'
export function staffIntakeDraft(db:DB,id:number){
 const w=db.prepare('SELECT w.customer_id,w.unit_id,w.status,u.category,u.brand,u.model,u.unit_type,u.serial FROM work_orders w JOIN customer_units u ON u.id=w.unit_id WHERE w.id=?').get(id) as any
 if(!w)throw new ValidationError('Work order not found')
 if(w.status==='closed')throw new ValidationError('Closed work orders cannot change intake answers')
 const previous=workOrderIntakes(db,id)[0]
 const current=intakeSettings(db)[w.category as 'mower'|'handheld'|'other']
 const compatible=previous&&previous.category===w.category&&previous.questions.every(q=>current.some(c=>JSON.stringify(c)===JSON.stringify(q)))
 const questions=previous&&previous.category===w.category&&!compatible?previous.questions:current
 if(!questions.length)throw new ValidationError('Set up intake questions for this equipment category in Work Order Settings first.')
 const unitLabel=[w.brand,w.model,w.unit_type,w.serial?'S/N '+w.serial:''].filter(Boolean).join(' ')
 const revision=crypto.createHash('sha256').update(JSON.stringify([w.customer_id,w.unit_id,w.category,unitLabel,previous?.id,questions])).digest('hex')
 return {revision,questions,answers:previous&&previous.category===w.category?previous.answers:{},unitLabel,category:w.category as 'mower'|'handheld'|'other',customerId:w.customer_id,unitId:w.unit_id}
}
export function saveStaffIntake(db:DB,id:number,b:any){return db.transaction(()=>{
 if(!b||typeof b.requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(b.requestId))throw new ValidationError('Invalid intake request')
 const prior=db.prepare('SELECT work_order_id,answers_json FROM work_order_intakes WHERE id=?').get(b.requestId) as any
 if(prior){if(prior.work_order_id!==id||prior.answers_json!==JSON.stringify(b.answers))throw new ValidationError('This intake request has already been used. Reload the ticket.');return}
 const draft=staffIntakeDraft(db,id)
 if(draft.revision!==b.revision)throw new ValidationError('The unit, questions or intake answers changed. Close and reopen the intake form.')
 if(hasWorkOrderKioskSession(db,id))throw new ValidationError('Cancel the active kiosk questionnaire before entering answers at the till.')
 const answers=intakeAnswers(draft.questions,b.answers),previous=workOrderIntakes(db,id)[0]
 let problem=(db.prepare('SELECT problem FROM work_orders WHERE id=?').get(id) as any).problem as string
 if(previous)problem=problem.replace(intakeIssueText(previous),'').trim()
 db.prepare('INSERT INTO work_order_intakes(id,work_order_id,unit_id,customer_id,category,unit_label,questions_json,answers_json,submitted_at) VALUES (?,?,?,?,?,?,?,?,?)').run(b.requestId,id,draft.unitId,draft.customerId,draft.category,draft.unitLabel,JSON.stringify(intakeBranch(draft.questions,answers).questions),JSON.stringify(answers),new Date().toISOString())
 problem=withLatestIntakeIssue(db,id,problem)
 db.prepare("UPDATE work_orders SET problem=?,updated_at=datetime('now') WHERE id=?").run(problem,id)
 db.prepare('INSERT INTO work_order_history(work_order_id,note,by_name) VALUES (?,?,?)').run(id,previous?'Staff corrected repair intake answers; previous submission retained.':'Staff entered customer repair intake answers at the till.',String(b.by??'Staff').slice(0,60))
 })()}
