import type {DB} from './db'
/** Use the actual closing event, never updated_at (notes can change after pickup). */
export function workOrderClosedAt(db:DB,id:number):string|null{
 const row=db.prepare(`SELECT CASE WHEN w.status='closed' THEN COALESCE(c.cancelled_at,
 (SELECT h.at FROM work_order_history h WHERE h.work_order_id=w.id AND h.status='closed' ORDER BY h.id DESC LIMIT 1)) ELSE NULL END AS at
 FROM work_orders w LEFT JOIN work_order_cancellations c ON c.work_order_id=w.id WHERE w.id=?`).get(id) as {at:string|null}|undefined
 if(!row?.at)return null
 const value=/Z$|[+-]\d{2}:\d{2}$/i.test(row.at)?row.at:row.at.replace(' ','T')+'Z'
 return Number.isFinite(Date.parse(value))?new Date(value).toISOString():null
}
