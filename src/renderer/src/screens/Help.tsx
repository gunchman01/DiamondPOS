import { useEffect, useMemo, useRef, useState } from 'react'
import manual from '../help/USER_MANUAL.md?raw'
import howTo from '../help/HOW_TO.md?raw'
import Markdown from '../Markdown'
import type { BootInfo } from '../../../shared/types'

import {helpSections,fillPlaceholders} from '../help/content'
export {helpSections,fillPlaceholders,slug,serverAddresses} from '../help/content'
export type {HelpSection} from '../help/content'

/** Help: the user manual with a contents list and search. `topic` = section to open at. */
export default function Help({ topic, onFeedback, boot, guide=false }: { guide?: boolean; topic?: string | null; onFeedback?: () => void; boot?: BootInfo }) {
  const [maintenanceMessage,setMaintenanceMessage]=useState('')
  // {server_ip}, {kiosk_url}… in the manual are filled in with this store's real addresses
  const sections = useMemo(() => helpSections(fillPlaceholders(guide?howTo:manual, boot)), [boot,guide])
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(topic && sections.some((s) => s.id === topic) ? topic : sections[0]?.id)
  const bodyRef = useRef<HTMLDivElement>(null)

  const q = query.trim().toLowerCase()
  const shown = q ? sections.filter((s) => (s.title + '\n' + s.body).toLowerCase().includes(q)) : sections

  const go = (id: string) => {
    setActive(id)
    document.getElementById('help-' + id)?.scrollIntoView({ block: 'start' })
  }
  useEffect(() => {
    if (topic) setTimeout(() => go(topic), 0)
  }, [topic])

  // Highlight the section being read in the contents list
  function onScroll() {
    const box = bodyRef.current
    if (!box) return
    const top = box.getBoundingClientRect().top + 40
    let current = shown[0]?.id
    for (const s of shown) {
      const el = document.getElementById('help-' + s.id)
      if (el && el.getBoundingClientRect().top <= top) current = s.id
    }
    if (current && current !== active) setActive(current)
  }

  return (
    <div className="help">
      <aside className="help-toc">
        <h2>{guide?'How To':'Help manual'}</h2>
        <input aria-label={guide?'Search how-to guides':'Search the manual'} placeholder={guide?'Search how-to guides…':'Search the manual…'} value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
        <nav>
          {shown.map((s) => (
            <button key={s.id} className={s.id === active ? 'active' : ''} onClick={() => go(s.id)}>
              {s.title}
            </button>
          ))}
          {shown.length === 0 && <p className="muted small">Nothing found for "{query}".</p>}
        </nav>
        <p className="muted small">{guide?'Step-by-step store procedures. Use the contents list or search for a task.':'Tip: press F1 on any screen to open Help.'}</p>
        <button onClick={async()=>{try{await window.pos.restoreFocus();setMaintenanceMessage('Keyboard focus restored. Click the field you want to type in.')}catch{setMaintenanceMessage('Could not restore focus. Close and reopen the application.')}}}>Restore keyboard focus</button>
        <button onClick={async()=>{try{await window.pos.openDiagnostics();setMaintenanceMessage('Diagnostic folder opened. application.log contains timing/lifecycle events, without customer or payment details.')}catch{setMaintenanceMessage('Could not open the diagnostics folder.')}}}>Open diagnostic logs</button>
        {maintenanceMessage&&<p className="muted small" role="status">{maintenanceMessage}</p>}
        {onFeedback && (
          <button onClick={onFeedback} title="Ideas, enhancement requests, problems or questions">
            💬 Can't find it? Send feedback
          </button>
        )}
      </aside>
      <div className="help-body" ref={bodyRef} onScroll={onScroll}>
        {shown.map((s) => (
          <section key={s.id} id={'help-' + s.id} className="help-section">
            <h2>{s.title}</h2>
            <Markdown text={s.body} highlight={query} />
          </section>
        ))}
      </div>
    </div>
  )
}
