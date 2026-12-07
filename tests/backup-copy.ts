import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {Readable} from 'node:stream'
import {openDatabase} from '../src/main/server/db'
import {createApp} from '../src/main/server'
import {createBackupManager,backupSettings,getBackupManager} from '../src/main/server/backup'
import {copyDestination,publishBackupCopy} from '../src/main/server/backupCopy'
export async function testBackupCopy(check:(n:string,f:()=>void)=>void,dir:string){
 const folder=path.join(dir,'backup-copy'),file=path.join(folder,'store.db'),local=path.join(folder,'local'),root=path.join(folder,'fake synced drive'),db=openDatabase(file),manager=createBackupManager(db,local)
 try{
 const config={intervalMinutes:60,keepCount:2,copyDirectory:root}
 const target=await manager.testDestination(config)
 check('folder write test creates a store-specific destination without enabling it or leaving probes',()=>{assert.ok(target?.startsWith(root+path.sep+'DiamondPOS-'));assert.equal(backupSettings(db).copyDirectory,undefined);assert.deepEqual(fs.readdirSync(target!),[])})
 check('copy destinations reject relative paths, URLs and malformed store identities',()=>{assert.throws(()=>copyDestination('relative/path','bad'));assert.throws(()=>copyDestination('https://drive.google.com','a'.repeat(36)));assert.throws(()=>copyDestination(root,'bad'))})
 manager.save(config)
 manager.save({intervalMinutes:30,keepCount:2})
 check('older clients changing interval/retention cannot silently disable a saved copy destination',()=>assert.equal(backupSettings(db).copyDirectory,root))
 const first=await manager.run(),overview=await manager.overview(),copied=overview.copy!.lastFile!
 check('a verified local snapshot is copied byte-for-byte and published only as a complete database',()=>{assert.ok(overview.status.lastVerifiedAt);assert.equal(overview.status.error,null);assert.equal(overview.copy!.error,null);assert.deepEqual(fs.readFileSync(first),fs.readFileSync(copied));assert.equal(overview.copy!.directory,target);assert.ok(overview.copy!.lastVerifiedAt);assert.ok(!fs.existsSync(copied+'.partial'))})
 const protectedFile=path.join(target!,'manual-copy.db'),foreignFolder=path.join(root,'AnotherStore');fs.writeFileSync(protectedFile,'keep');fs.mkdirSync(foreignFolder);fs.writeFileSync(path.join(foreignFolder,'store-auto-2000-01-01T00-00-00-000Z.db'),'keep')
 await manager.run();await manager.run()
 check('retention is scoped to completed snapshots in this store subfolder',()=>{assert.equal(fs.readdirSync(target!).filter(n=>n.endsWith('.db')&&n.startsWith('store-auto-')).length,2);assert.equal(fs.readFileSync(protectedFile,'utf8'),'keep');assert.equal(fs.readFileSync(path.join(foreignFolder,'store-auto-2000-01-01T00-00-00-000Z.db'),'utf8'),'keep')})
 const good=await manager.overview(),before=fs.readdirSync(target!).sort(),originalRename=fs.promises.rename
 try{fs.promises.rename=async(from,to)=>{if(String(to).startsWith(target!+path.sep))throw Error('Simulated Drive folder unavailable');return originalRename(from,to)};await manager.run()}finally{fs.promises.rename=originalRename}
 const failed=await manager.overview()
 check('copy failure preserves the last good copy and all local backup success information',()=>{assert.equal(failed.status.error,null);assert.ok(failed.lastFile&&fs.existsSync(failed.lastFile));assert.equal(failed.copy!.lastVerifiedAt,good.copy!.lastVerifiedAt);assert.equal(failed.copy!.lastFile,good.copy!.lastFile);assert.match(failed.copy!.error!,/Drive folder unavailable/);assert.deepEqual(fs.readdirSync(target!).sort(),before)})
 await manager.run();const recovered=await manager.overview()
 check('a later backup retries the copy and clears its failure without another settings save',()=>{assert.equal(recovered.copy!.error,null);assert.ok(fs.existsSync(recovered.copy!.lastFile!))})
 const originalUnlink=fs.promises.unlink
 try{fs.promises.unlink=async filename=>{if(String(filename).startsWith(target!+path.sep))throw Error('Simulated copy retention error');return originalUnlink(filename)};await manager.run()}finally{fs.promises.unlink=originalUnlink}
 const cleanup=await manager.overview();check('copy cleanup failure is reported separately after a successful verified copy',()=>{assert.equal(cleanup.copy!.error,null);assert.match(cleanup.copy!.cleanupError!,/retention/);assert.ok(fs.existsSync(cleanup.copy!.lastFile!));assert.equal(cleanup.status.error,null)})
 await manager.run()
 const afterCleanup=await manager.overview();check('copy retention cleanup is retried on a later backup',()=>assert.equal(afterCleanup.copy!.cleanupError,null))
 const originalStream=fs.createReadStream,corruptTarget=path.join(folder,'checksum')
 try{(fs as any).createReadStream=(filename:any,options:any)=>String(filename).endsWith('.partial')?Readable.from(['corrupted bytes']):originalStream(filename,options);await assert.rejects(publishBackupCopy(afterCleanup.lastFile!,corruptTarget),/checksum/)}finally{fs.createReadStream=originalStream}
 check('checksum mismatch never publishes an incomplete or corrupt copy',()=>assert.deepEqual(fs.readdirSync(corruptTarget),[]))
 const cancel=new AbortController();cancel.abort();await assert.rejects(publishBackupCopy(afterCleanup.lastFile!,path.join(folder,'aborted'),cancel.signal),/interrupted/)
 check('cancelled copying cannot publish a database',()=>assert.equal(fs.existsSync(path.join(folder,'aborted')),false))
 const switched=path.join(folder,'different destination');await manager.testDestination({...config,copyDirectory:switched});manager.save({...config,copyDirectory:switched})
 const changed=await manager.overview()
 check('changing destinations clears the displayed copy success until the new folder has a copy',()=>{assert.equal(changed.copy!.lastVerifiedAt,null);assert.equal(changed.copy!.lastFile,null);assert.ok(fs.existsSync(good.copy!.directory))})
 manager.save({...config,copyDirectory:''});await manager.run();const disabled=await manager.overview()
 check('disabling additional copies retains local backups and does not remove old copy folders',()=>{assert.equal(disabled.copy,null);assert.ok(disabled.status.lastVerifiedAt);assert.ok(fs.existsSync(target!))})
 const saved=backupSettings(db);assert.throws(()=>manager.save({...config,copyDirectory:'not-absolute'}),/full folder path/)
 check('invalid copy configuration leaves the saved schedule unchanged',()=>assert.deepEqual(backupSettings(db),saved))
 db.prepare("UPDATE settings SET value=? WHERE key='backup_settings'").run(JSON.stringify({...config,copyDirectory:'invalid-relative'}));await manager.run();const invalidStored=await manager.overview()
 check('an invalid restored copy path cannot stop verified local backups',()=>{assert.equal(invalidStored.status.error,null);assert.ok(fs.existsSync(invalidStored.lastFile!));assert.match(invalidStored.copy!.error!,/full folder path/)})
 await manager.stop()
 // Gate a real backup to check settings cannot retarget an in-flight operation.
 let release!:()=>void;const gate=new Promise<void>(r=>release=r),proxy=new Proxy(db,{get(t,k){if(k==='backup')return async(...args:any[])=>{await gate;return (t.backup as any)(...args)};const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v}}),busy=createBackupManager(proxy,local)
 busy.save(config);const running=busy.run();check('copy folder cannot change in the middle of a backup',()=>assert.throws(()=>busy.save({...config,copyDirectory:switched}),/Wait for the current backup/));release();await running;await busy.stop()
 const app=createApp(db,{dbFile:file,apiKey:'copy-test',port:0,appVersion:'test'}),server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r))
 const base=`http://127.0.0.1:${(server.address() as any).port}`,headers={'X-Api-Key':'copy-test','Content-Type':'application/json'}
 try{
 const denied=await fetch(base+'/api/backups/test-destination',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({copyDirectory:root})})
 check('testing a server destination requires paired staff credentials',()=>assert.equal(denied.status,401))
 const bad=await fetch(base+'/api/backups/settings',{method:'PUT',headers,body:JSON.stringify({...config,copyDirectory:'https://drive.google.com'})})
 const occupied=path.join(folder,'a-file');fs.writeFileSync(occupied,'not a folder')
 const invalid=await fetch(base+'/api/backups/settings',{method:'PUT',headers,body:JSON.stringify({...config,copyDirectory:occupied})})
 check('the settings API rejects URLs and unwritable/non-folder targets before persisting',()=>{assert.equal(bad.status,400);assert.equal(invalid.status,400);assert.equal(backupSettings(db).copyDirectory,root)})
 const test=await fetch(base+'/api/backups/test-destination',{method:'POST',headers,body:JSON.stringify({copyDirectory:switched})}),testBody=await test.json() as any
 const save=await fetch(base+'/api/backups/settings',{method:'PUT',headers,body:JSON.stringify({...config,copyDirectory:switched})})
 const ran=await fetch(base+'/api/backups/run',{method:'POST',headers,body:'{}'}),data=await ran.json() as any
 const operations=await fetch(base+'/api/operations/status',{headers}),op=await operations.json() as any
 check('server folder test, save, run and Home status report the same verified additional copy',()=>{assert.equal(test.status,200);assert.ok(testBody.directory.startsWith(switched));assert.equal(save.status,200);assert.equal(ran.status,200);assert.equal(data.copy.error,null);assert.equal(data.copy.lastVerifiedAt,op.backup.copy.lastVerifiedAt);assert.deepEqual(fs.readFileSync(data.lastFile),fs.readFileSync(data.copy.lastFile))})
 }finally{await getBackupManager(db,local).stop();await new Promise<void>(r=>server.close(()=>r()))}
 }finally{await manager.stop();db.close()}
 // Path and status survive server restart; no live database file was put in the synced folder.
 const reopened=openDatabase(file);try{check('configured server folder and completed-copy status persist across restart',()=>{assert.ok(backupSettings(reopened).copyDirectory?.includes('different destination'));assert.ok(!fs.existsSync(path.join(root,'store.db')))})}finally{reopened.close()}
}
