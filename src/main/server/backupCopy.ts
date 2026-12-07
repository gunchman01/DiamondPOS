import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {Transform} from 'node:stream'
import {pipeline} from 'node:stream/promises'
/** No deletion or publication takes place in the selected parent directory. */
export function copyDestination(root:string,storeId:string):string{
 if(!path.isAbsolute(root)||root.includes('\0'))throw Error('Enter a full folder path on the Store Server, not a web URL or relative path.')
 if(!/^[a-f0-9-]{36}$/.test(storeId))throw Error('Invalid backup store identifier')
 return path.join(path.resolve(root),'DiamondPOS-'+storeId)
}
export async function testCopyDestination(directory:string){
 await fs.promises.mkdir(directory,{recursive:true})
 const probe=path.join(directory,'.diamondpos-write-test-'+crypto.randomUUID())
 let handle:fs.promises.FileHandle|undefined
 try{handle=await fs.promises.open(probe,'wx',0o600);await handle.writeFile('DiamondPOS backup folder write test');await handle.close();handle=undefined;await fs.promises.unlink(probe)}
 finally{await handle?.close().catch(()=>{});await fs.promises.rm(probe,{force:true}).catch(()=>{})}
}
/** Copy an already verified immutable snapshot, compare bytes, then publish as .db. */
export async function publishBackupCopy(source:string,directory:string,signal?:AbortSignal){
 const name=path.basename(source)
 if(!/^store-auto-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.db$/.test(name))throw Error('Only a completed scheduled backup can be copied')
 if(signal?.aborted)throw Error('Backup copy interrupted during shutdown')
 await fs.promises.mkdir(directory,{recursive:true})
 const target=path.join(directory,name),temporary=target+'.partial',hash=crypto.createHash('sha256')
 try{
  await pipeline(fs.createReadStream(source),new Transform({transform(chunk,_encoding,cb){hash.update(chunk);cb(null,chunk)}}),fs.createWriteStream(temporary,{flags:'wx',mode:0o600}),{signal})
  const copiedHash=crypto.createHash('sha256')
  for await(const chunk of fs.createReadStream(temporary,{signal}))copiedHash.update(chunk)
  if(hash.digest('hex')!==copiedHash.digest('hex'))throw Error('Backup copy checksum did not match the verified local backup')
  if(signal?.aborted)throw Error('Backup copy interrupted during shutdown')
  await fs.promises.rename(temporary,target)
  return target
 }catch(e){await fs.promises.rm(temporary,{force:true}).catch(()=>{});throw e}
}
