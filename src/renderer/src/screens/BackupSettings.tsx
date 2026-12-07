import { useEffect, useState } from 'react'
import type { BackupOverview } from '../../../shared/backups'
import { api } from '../api'

const when = (value: string | null) => value ? new Date(value).toLocaleString() : 'Not yet recorded'
const size = (bytes: number) => bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`
export default function BackupSettings() {
  const [data, setData] = useState<BackupOverview | null>(null)
  const [interval, setIntervalMinutes] = useState(60)
  const [keep, setKeep] = useState('12')
  const [copyDirectory,setCopyDirectory]=useState(''),[isServer,setIsServer]=useState(false)
  useEffect(()=>{window.pos.getBootInfo().then(b=>setIsServer(b.config.mode==='server')).catch(()=>{})},[])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    let closed = false
    api.backups().then((v) => { if (!closed) { setData(v); setIntervalMinutes(v.settings.intervalMinutes); setKeep(String(v.settings.keepCount));setCopyDirectory(v.settings.copyDirectory??'') } }).catch((e) => { if (!closed) setError(e.message) })
    const timer = window.setInterval(() => { api.backups().then((v) => { if (!closed) setData(v) }).catch((e) => { if (!closed) setError(e.message) }) }, 15000)
    return () => { closed = true; window.clearInterval(timer) }
  }, [])
  async function save() {
    if (!/^\d+$/.test(keep) || Number(keep) < 1 || Number(keep) > 365) { setError('Keep between 1 and 365 recent backups.'); return }
    setBusy(true); setError(''); setMessage('')
    try { const saved=await api.saveBackupSettings({ intervalMinutes: interval, keepCount: Number(keep),copyDirectory });setData(saved);setCopyDirectory(saved.settings.copyDirectory??''); setMessage('Backup settings saved on the Store Server. The next backup uses this schedule. Retention is applied after the next successful backup.') }
    catch(e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  async function run() {
    setBusy(true); setError(''); setMessage('')
    try { const result = await api.runBackup(); setData(result); setMessage(result.copy?.error?'Local backup verified, but the additional folder copy failed. Review the copy status below.':result.copy?.cleanupError||result.cleanupError?'Backup verified; review the cleanup warning below.':result.copy?'Local backup and additional folder copy verified. Check your sync app for online upload status.':'Backup completed and verified. Retention cleanup finished.') }
    catch(e) { setError(`${(e as Error).message} If the request timed out, check status before trying again; the server may still be working.`) }
    finally { setBusy(false) }
  }
  return <div className="backup-settings">
    <p>These settings apply to the <b>Store Server</b>, whichever computer you open this page from. Backups run while the server POS is open. A verified backup is also taken at server startup.</p>
    {error && <p className="error-text" role="alert">{error}</p>}
    {message && <p className="ok-text" role="status">{message}</p>}
    {!data ? <p>Loading server backup settings…</p> : <>
      <div className="row gap" style={{alignItems:'end',flexWrap:'wrap'}}>
        <label>Backup frequency<select value={interval} disabled={busy} onChange={(e) => setIntervalMinutes(Number(e.target.value))}>
          <option value={15}>Every 15 minutes</option><option value={30}>Every 30 minutes</option><option value={60}>Every hour</option><option value={240}>Every 4 hours</option><option value={1440}>Every 24 hours</option>
        </select></label>
        <label>Recent copies to keep<input type="number" min={1} max={365} step={1} value={keep} disabled={busy} onChange={(e) => setKeep(e.target.value)} /></label>
        <button className="primary" disabled={busy} onClick={save}>Save backup settings</button>
        <button disabled={busy || data.status.running} onClick={run}>{busy || data.status.running ? 'Working…' : 'Back Up Now'}</button>
      </div>
      <section className="card form"><h3>Additional backup folder · Google Drive or other storage</h3>
        <label>Folder path on the Store Server (optional)<input value={copyDirectory} disabled={busy} onChange={e=>setCopyDirectory(e.target.value)} placeholder="Choose a synced folder, or leave blank for local backups only"/></label>
        <div className="row gap"><button disabled={busy||!isServer} onClick={async()=>{setError('');try{const folder=await window.pos.chooseBackupCopyFolder();if(folder)setCopyDirectory(folder)}catch(e){setError((e as Error).message)}}}>Browse on Store Server…</button><button disabled={busy||!copyDirectory.trim()} onClick={async()=>{setBusy(true);setError('');setMessage('');try{const r=await api.testBackupDestination(copyDirectory);setMessage('Folder write test passed: '+r.directory+'. Click Save backup settings to use it.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}>Test folder</button><button disabled={busy||!copyDirectory} onClick={()=>setCopyDirectory('')}>Clear folder</button></div>
        <p className="small muted">Install your sync app on the Store Server and choose a folder it keeps locally available. Browse is only available on that PC; from a till, enter the server's full folder path. Click Save backup settings, then Back Up Now to verify. The app creates a separate DiamondPOS store subfolder and keeps the same number of recent copies there. Old folders/copies are not moved or deleted when you change this setting.</p>
        <p className="small muted">Local verified backups continue even if this copy fails. DiamondPOS verifies the file copy, not its online upload; check Google Drive/your sync app to confirm cloud synchronization. Sync completed backups, not the live store database.</p>
      </section>
      <p className="small muted">Retention counts scheduled, startup and Back Up Now copies together. Older copies are removed only after a new snapshot passes SQLite verification. Changing retention does not immediately delete files. Pre-migration backups (store-before-v…) and other files are never removed by this cleanup.</p>
      <h3>Server backup status</h3>
      <dl className="backup-details">
        <dt>Status</dt><dd>{data.status.running ? 'Backup in progress' : data.schedulerRunning ? 'Schedule running' : 'Schedule not running'}</dd>
        <dt>Last successful backup</dt><dd>{when(data.status.lastVerifiedAt)}</dd>
        <dt>Next scheduled backup</dt><dd>{data.status.running ? 'Scheduled after the current backup finishes' : data.nextBackupAt ? when(data.nextBackupAt) : 'Not scheduled — server must be running'}</dd>
        <dt>Last attempt</dt><dd>{when(data.status.lastAttemptAt)}</dd>
        <dt>Backup folder (server PC)</dt><dd><code>{data.directory}</code></dd>
        <dt>Folder size</dt><dd>{size(data.totalBytes)} · {data.fileCount} files</dd>
        <dt>Recent managed copies</dt><dd>{data.managedCount} · saved retention: {data.settings.keepCount}</dd>
        <dt>Other files kept separately</dt><dd>{data.protectedCount} (including any pre-migration snapshots or incomplete files)</dd>
        <dt>Latest verified file</dt><dd><code>{data.lastFile ?? 'Not recorded for an earlier backup'}</code></dd>
      </dl>
      {data.status.error && <p className="error-text">Last backup failure ({when(data.status.lastFailureAt)}): {data.status.error}. The previous verified backup time is retained.</p>}
      {data.cleanupError && <p className="error-text">Backup succeeded, but older files could not all be removed: {data.cleanupError}</p>}
      {data.copy&&<section className="card"><h3>Additional folder copy status</h3><dl className="backup-details"><dt>Saved copy folder</dt><dd><code>{data.copy.directory}</code></dd><dt>Last copy attempt</dt><dd>{when(data.copy.lastAttemptAt)}</dd><dt>Last verified copy</dt><dd>{when(data.copy.lastVerifiedAt)}</dd><dt>Latest copied file</dt><dd><code>{data.copy.lastFile??'No verified copy yet'}</code></dd></dl>{data.copy.error&&<p className="error-text">Additional copy failed: {data.copy.error}. The local backup remains available. Check the server folder/sync app, then use Back Up Now.</p>}{data.copy.cleanupError&&<p className="error-text">Copy verified, but retention cleanup failed: {data.copy.cleanupError}</p>}<p className="muted small">Online upload status is not available to DiamondPOS. Confirm it in your sync app.</p></section>}
      <p className="muted">The local backup folder always stays on the Store Server. An optional synced-folder copy can protect against loss of that PC after your provider finishes uploading it. This page does not restore a database.</p>
    </>}
  </div>
}
