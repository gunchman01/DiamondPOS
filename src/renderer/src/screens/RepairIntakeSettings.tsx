import {useState} from 'react'
import type {IntakeSettings,IntakeQuestion} from '../../../shared/repairIntake'
import type {UnitCategory} from '../../../shared/workorders'
const options=(q:IntakeQuestion)=>q.type==='yesno'?['Yes','No','Not sure']:q.type==='choice'?q.choices:[]
export default function RepairIntakeSettings({value,onChange,disabled}:{value:IntakeSettings|null;onChange:(v:IntakeSettings)=>void;disabled:boolean}){
 const [category,setCategory]=useState<UnitCategory>('mower')
 const labels={mower:'Mowers',handheld:'Handhelds',other:'Other equipment'}
 function update(id:string,patch:Partial<IntakeQuestion>){if(value)onChange({...value,[category]:value[category].map(q=>q.id===id?{...q,...patch}:q)})}
 function runPreset(){if(!value?.[category][0]||value[category][0].type!=='yesno')return;const first=value[category][0];onChange({...value,[category]:value[category].map((q,i)=>i===0?{...q,showWhen:undefined,endOn:['No']}:{...q,showWhen:{questionId:first.id,answer:'Yes'},endOn:undefined})})}
 return <section className="card form"><h3>Customer kiosk · Repair intake questions</h3><p>Create a different questionnaire for each category, then use the main Save settings button. Earlier submissions keep their original questions and answers.</p>{!value?<p>Loading questions…</p>:<fieldset disabled={disabled} style={{border:0,padding:0,margin:0,minWidth:0}}>
 <div className="row gap">{Object.entries(labels).map(([key,label])=><button type="button" className={category===key?'primary':''} key={key} onClick={()=>setCategory(key as UnitCategory)}>{label}</button>)}</div>
 <p>Show follow-ups only for a selected answer to an earlier question. A finish rule hides all remaining questions and immediately submits the customer's answers once required visible questions are answered. Removing a question clears rules depending on it.</p>
 <button type="button" disabled={value[category][0]?.type!=='yesno'} onClick={runPreset}>Set first question: No submits / Yes shows follow-ups</button>
 {value[category].map((q,index)=>{const parents=value[category].slice(0,index).filter(v=>options(v).length),parent=parents.find(v=>v.id===q.showWhen?.questionId);return <div className="card form" key={q.id}>
 <label>Question {index+1}<input maxLength={300} value={q.label} onChange={e=>update(q.id,{label:e.target.value})}/></label>
 <div className="row gap"><label>Answer type<select value={q.type} onChange={e=>update(q.id,{type:e.target.value as IntakeQuestion['type'],endOn:undefined})}><option value="text">Written answer</option><option value="yesno">Yes / No / Not sure</option><option value="choice">Multiple choice</option></select></label><label><input type="checkbox" checked={q.required} onChange={e=>update(q.id,{required:e.target.checked})}/> Required</label>
 <button type="button" onClick={()=>onChange({...value,[category]:value[category].filter(v=>v.id!==q.id).map(v=>v.showWhen?.questionId===q.id?{...v,showWhen:undefined}:v)})}>Remove</button>
 <button type="button" disabled={index===0} onClick={()=>{const list=[...value[category]];[list[index-1],list[index]]=[list[index],list[index-1]];onChange({...value,[category]:list})}}>Move up</button></div>
 {q.type==='choice'&&<label>Choices (one per line, 2–10 choices)<textarea rows={4} value={q.choices.join('\n')} onChange={e=>update(q.id,{choices:e.target.value.split('\n')})}/></label>}
 <div className="row gap"><label>Show this question<select value={q.showWhen?.questionId??''} onChange={e=>{const p=parents.find(v=>v.id===e.target.value);update(q.id,{showWhen:p?{questionId:p.id,answer:options(p)[0]}:undefined})}}><option value="">Always</option>{parents.map(p=><option key={p.id} value={p.id}>When: {p.label}</option>)}</select></label>
 {q.showWhen&&<label>Answer is<select value={q.showWhen.answer} onChange={e=>update(q.id,{showWhen:{...q.showWhen!,answer:e.target.value}})}>{parent?options(parent).map(a=><option key={a}>{a}</option>):<option value={q.showWhen.answer}>Rule needs an earlier question — clear or correct it</option>}</select></label>}
 {options(q).length>0&&<label>Finish and submit when answer is<select value={q.endOn?.[0]??''} onChange={e=>update(q.id,{endOn:e.target.value?[e.target.value]:undefined})}><option value="">Never — continue questionnaire</option>{options(q).map(a=><option key={a}>{a}</option>)}</select></label>}</div>
 </div>})}
 <button type="button" disabled={value[category].length>=20} onClick={()=>onChange({...value,[category]:[...value[category],{id:crypto.randomUUID(),label:'',type:'text',required:false,choices:[]}]})}>Add question</button>{!value[category].length&&<p>No questionnaire will be available for this category until you add questions.</p>}
 </fieldset>}</section>
}
