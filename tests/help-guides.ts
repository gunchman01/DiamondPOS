import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {helpSections,fillPlaceholders} from '../src/renderer/src/help/content'
import type {BootInfo} from '../src/shared/types'
export function testHelpGuides(check:(n:string,f:()=>void)=>void){
 const read=(name:string)=>fs.readFileSync(path.join(process.cwd(),'src/renderer/src/help',name),'utf8')
 const guide=read('HOW_TO.md'),sections=helpSections(guide),manual=helpSections(read('USER_MANUAL.md'))
 check('how-to guide contents have unique searchable anchors and numbered procedures',()=>{assert.ok(sections.length>=40);assert.equal(new Set(sections.map(s=>s.id)).size,sections.length);for(const s of sections){assert.ok(s.body.trim(),s.title);if(!s.title.startsWith('Start here')&&!s.title.startsWith('Troubleshoot'))assert.match(s.body,/^1\. /m,s.title)}})
 check('existing context-sensitive help targets still exist after manual corrections',()=>{for(const id of ['getting-started','the-home-screen','making-a-sale','held-receipts','customers-on-a-sale','work-orders-repairs','items','quickbooks','settings','reports','sales-history','end-of-day-closeout'])assert.ok(manual.some(s=>s.id===id),id)})
 const boot={config:{mode:'till',serverUrl:'http://192.168.7.20:4580'},lanAddresses:[]} as unknown as BootInfo
 const resolved=fillPlaceholders(guide,boot)
 check('how-to kiosk instructions use the connected server instead of a hardcoded example',()=>{assert.ok(resolved.includes('http://192.168.7.20:4580/kiosk'));assert.ok(!/\{(?:server_ip|kiosk_url|port)s?\}/.test(resolved))})
 check('how-to search can find full setup and repair-to-payment procedures',()=>{for(const term of ['set up the store server','connect another till','make a simple cash sale','complete or correct repair intake','finish the repair','retry failed quickbooks','count and save end of day'])assert.ok(sections.some(s=>s.title.toLowerCase().includes(term)),term)})
}
