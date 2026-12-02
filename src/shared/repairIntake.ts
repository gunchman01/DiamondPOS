import type {UnitCategory} from './workorders'
export type IntakeQuestion={id:string;label:string;type:'text'|'yesno'|'choice';required:boolean;choices:string[];showWhen?:{questionId:string;answer:string};endOn?:string[]}
export type IntakeSettings=Record<UnitCategory,IntakeQuestion[]>
export interface IntakeResponse {id:string;category:UnitCategory;unitLabel:string;submittedAt:string;questions:IntakeQuestion[];answers:Record<string,string>}
const question=(id:string,label:string,type:IntakeQuestion['type']='text'):IntakeQuestion=>({id,label,type,required:true,choices:[]})
export const DEFAULT_INTAKE: IntakeSettings={
 mower:[question('starts','Does it start and run?','yesno'),question('cutdrive','Describe any cutting or drive problems.'),question('noiseleaks','Describe any unusual noises or leaks.'),question('when','When did the problem begin?')],
 handheld:[question('starts','Does it start and run?','yesno'),question('stalls','Does it stall or lose power?','yesno'),question('operation','Describe any cutting, feeding or blowing problems.'),question('when','When did the problem begin?')],
 other:[question('problem','Describe the problem with this equipment.'),question('when','When did the problem begin?'),question('other','Is there anything else the mechanic should know?')]
}

export const PENDING_REPAIR_ISSUE='Awaiting customer repair questionnaire.'
export function intakeIssueText(response:IntakeResponse):string{
 return ['Customer repair questionnaire ('+response.submittedAt+')',...response.questions.map(q=>q.label+'\n'+(response.answers[q.id]||'Not answered'))].join('\n\n')
}
export function mergeIntakeProblemDraft(draft:string,previous:string,fresh:string):string{
 if(draft===previous)return fresh
 if(fresh===previous)return draft
 const addition=fresh.startsWith(previous)&&previous!==PENDING_REPAIR_ISSUE?fresh.slice(previous.length).trim():fresh
 const base=draft===PENDING_REPAIR_ISSUE?'':draft
 return !addition||base.includes(addition)?base:[base,addition].filter(Boolean).join('\n\n')
}

/** Self-contained: the same function is embedded in the kiosk page and used by server validation. */
export function intakeBranch(questions:IntakeQuestion[],answers:Record<string,string>){
 const visible:IntakeQuestion[]=[],shown=new Set<string>();let finished=false
 for(const q of questions){
  if(q.showWhen&&(!shown.has(q.showWhen.questionId)||answers[q.showWhen.questionId]!==q.showWhen.answer))continue
  visible.push(q);shown.add(q.id)
  if(q.endOn?.includes(String(answers[q.id]??'').trim())){finished=true;break}
 }
 return {questions:visible,finished}
}

export interface StaffIntakeDraft {revision:string;questions:IntakeQuestion[];answers:Record<string,string>;unitLabel:string;category:UnitCategory}
