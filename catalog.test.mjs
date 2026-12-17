import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {serve,button,wav} from './release.fixture.mjs'

const root=await mkdtemp(join(tmpdir(),'obsidian-catalog-'))
const server=await serve()
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
function frame(key,data){
  const header=Buffer.alloc(10)
  header.write(key)
  header.writeUInt32BE(data.length,4)
  return Buffer.concat([header,data])
}
function song(title,artist,album,number,disc,credit,picture,compilation){
  const tags={TIT2:title,TPE1:artist,TALB:album,TRCK:number,TPOS:disc,TPE2:credit,TYER:album?'2024':'',TCMP:compilation?'1':''}
  const parts=Object.entries(tags).filter(([,v])=>v).map(([k,v])=>frame(k,Buffer.from('\0'+v)))
  if(picture)parts.push(frame('APIC',Buffer.concat([Buffer.from('\0image/png\0\x03\0'),picture])))
  const data=Buffer.concat(parts),chunk=Buffer.alloc(18)
  chunk.write('id3 ')
  chunk.writeUInt32LE(data.length+10,4)
  chunk.write('ID3\x03',8)
  for(let i=0;i<4;i++)chunk[17-i]=(data.length>>(7*i))&127
  const b=Buffer.concat([wav().buffer,chunk,data,Buffer.alloc(data.length%2)])
  b.writeUInt32LE(b.length-8,4)
  return b
}

try{
 const p=await browser.newPage({viewport:{width:1366,height:960}})
 p.setDefaultTimeout(8000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
   window.contexts=0
   window.AudioContext=class extends AudioContext{constructor(...args){super(...args);window.contexts++}}
 })
 await p.goto(server.url)
 await p.waitForFunction(()=>navigator.serviceWorker.controller)
 await p.context().setOffline(true)
 await p.reload()
 const click=name=>button(p,name).click()
 await click('Library')
 assert.equal(await button(p,'Albums').getAttribute('aria-pressed'),'true')
 const pictures=(await p.evaluate(()=>Array.from({length:6},(_,i)=>{
   const c=document.createElement('canvas')
   c.width=c.height=400
   const g=c.getContext('2d')
   g.fillStyle=['#28174b','#212744','#173637','#40172d','#382c25','#161729'][i]
   g.fillRect(0,0,400,400)
   g.strokeStyle=['#b79aff','#76c8ff','#6fdac9','#ff85a8','#ffc784','#ede9fe'][i]
   for(let n=0;n<52;n++){
     g.beginPath()
     g.ellipse(200,180+Math.sin(n*.08)*30,155-n*1.6,105-n*1.8,n*.045+i*.5,0,Math.PI*2)
     g.stroke()
   }
   g.fillStyle=g.strokeStyle
   g.font='bold 15px monospace'
   g.fillText('OSC  /  0'+(i+1),26,368)
   return c.toDataURL().split(',')[1]
 }))).map(v=>Buffer.from(v,'base64'))
 await mkdir(join(root,'disc'))
 const data=[
 ['final','Final','Kiri','Arc','1','2','Kiri',pictures[1]],
 ['intro','Intro','Kiri','Arc','1','1','Kiri',pictures[0]],
 ['duet','Duet','Guest','Arc','2','1','Kiri',pictures[2]],
 ['10','Ten','Kiri','Arc',null,'1','Kiri'],
 ['2','Two','Kiri','Arc',null,'1','Kiri'],
 ['other','Light','Sora','Arc','1','1',null,pictures[3]],
 ['plain','Unfiled','Sora'],['plain2','Sketch','Kiri'],
 ['sky','Sky','Guest','Night Shift','2',null,null,pictures[4],true],
 ['sand','Sand','Sora','Night Shift','1',null,null,null,true],
 ['ice','Ice','Kiri','Winter','1',null,null,pictures[5]]]
 for(const [file,...args] of data)await writeFile(join(file==='final'?join(root,'disc'):root,file+'.wav'),song(...args))
 await click('Import music')
 const picker=p.waitForEvent('filechooser')
 await click('Import folder')
 await (await picker).setFiles(root)
 await p.locator('.import-progress').getByRole('button',{name:'Close'}).click()
 const cards=p.locator('.catalog-card')
 const card=(title,artist='')=>cards.filter({has:p.getByText(title,{exact:true})}).filter({hasText:artist})
 const titles=()=>p.locator('.track b').allTextContents()
 const search=p.getByLabel('Search',{exact:true})
 const coverSize=async loc=>loc.evaluate(async img=>{await img.decode();const c=document.createElement('canvas');c.width=c.height=400;c.getContext('2d').drawImage(img,0,0);return atob(c.toDataURL().split(',')[1]).length})
 const snap=async id=>{
   if(!await p.evaluate(()=>!!window.axe))await p.evaluate(readFileSync('node_modules/axe-core/axe.min.js','utf8'))
   for(const [width,height,suffix] of [[1366,960,''],[390,844,'-mobile']]){
     await p.setViewportSize({width,height})
     await p.mouse.move(0,0)
     await p.waitForTimeout(220)
     assert.ok(await p.evaluate(()=>['.scroll-area','.library'].every(s=>{
       const el=document.querySelector(s)
       return el.scrollWidth<=el.clientWidth+1
     })),id+suffix+' overflow')
     const issues=await p.evaluate(async()=> (await window.axe.run(document.querySelector('.library'),{
       runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
     })).violations.map(v=>v.id+' '+v.nodes[0].target.join(' ')))
     assert.deepEqual(issues,[],id+suffix+' '+JSON.stringify(issues))
     await p.screenshot({path:'screenshots/'+id+suffix+'.png',animations:'disabled'})
   }
   await p.setViewportSize({width:1366,height:960})
 }
 console.log('Albums',await cards.allTextContents())
 assert.equal(await cards.count(),6)
 assert.equal(await card('Unknown Album').count(),2)
 assert.equal(await card('Arc').count(),2)
 assert.equal(await card('Night Shift','Various Artists').count(),1)
 assert.equal(await coverSize(card('Night Shift').locator('img')),pictures[4].length)
 assert.equal(await coverSize(card('Arc','Kiri').locator('img')),pictures[0].length)
 assert.equal(await card('Unknown Album').locator('.sleeve').count(),2)
 assert.match(await card('Arc','Kiri').innerText(),/0:50/)
 await snap('albums')
 await search.fill('kiri')
 assert.equal(await cards.count(),3)
 await search.fill('absent')
 await p.getByText('No matches').waitFor()
 await click('Clear filters')
 await p.getByLabel('Sort albums').selectOption('tracks')
 assert.match(await cards.first().innerText(),/5 TRACKS/i)
 await click('List view')
 await p.locator('.catalog.lines').waitFor()
 await click('Grid view')
 await click('Artists')
 await snap('artists')
 assert.equal(await cards.count(),3)
 await search.fill('kiri')
 assert.equal(await cards.count(),1)
 assert.equal(await coverSize(cards.locator('img')),pictures[0].length)
 await cards.click()
 await snap('artist-detail')
 assert.equal(await cards.count(),3)
 assert.equal((await titles()).length,7)
 await card('Arc').click()
 const expected=['Intro','Duet','Two','Ten','Final']
 assert.deepEqual(await titles(),expected)
 await p.getByText('Kiri · 2024').waitFor()
 const selected=async text=>p.locator('.track[aria-current=true]').getByText(text,{exact:true}).waitFor()
 await click('Play album')
 await p.waitForFunction(()=>document.querySelector('audio').currentTime>0)
 await selected('Intro')
 await click('Next')
 await selected('Duet')
 await click('Previous')
 await selected('Intro')
 await snap('album-detail')
 for(const [w,h] of [[320,568],[390,844],[768,1024],[900,1440],[1366,768]]){
   for(const [width,height] of [[w,h],[h,w]]){
     await p.setViewportSize({width,height})
     assert.ok(await p.evaluate(()=>['.scroll-area','.library','.release-heading','.detail-rows'].every(sel=>{
       const el=document.querySelector(sel)
       return el.scrollWidth<=el.clientWidth+1
     })),width+' overflow')
   }
 }
 await p.setViewportSize({width:1366,height:960})
 await click('Shuffle album')
 const sequence=[]
 for(let i=0;i<5;i++){
   if(i)await click('Next')
   sequence.push(await p.locator('.track[aria-current=true] b').innerText())
 }
 assert.deepEqual(sequence.slice().sort(),expected.slice().sort())
 assert.notDeepEqual(sequence,expected)
 assert.deepEqual(await titles(),expected)
 assert.ok(await button(p,'Next').isDisabled())
 await click('Pause')
 assert.equal(await p.evaluate(()=>window.contexts),1)
 await click('Back')
 await p.locator('.release-heading').getByText('Kiri',{exact:true}).waitFor()
 await click('Back')
 assert.equal(await search.inputValue(),'kiri')
 await p.reload()
 await click('Library')
 assert.equal(await button(p,'Artists').getAttribute('aria-pressed'),'true')
 await click('Albums')
 await card('Arc','Kiri').click()
 p.on('dialog',d=>d.accept())
 await click('Actions for Intro')
 await click('Delete')
 await p.waitForFunction(()=>document.querySelectorAll('.track').length===4)
 assert.equal(await coverSize(p.locator('.release-heading img')),pictures[2].length)
 await click('Back')
 assert.equal(await coverSize(card('Arc','Kiri').locator('img')),pictures[2].length)
 await click('Playlists')
 await p.getByLabel('Playlist name').fill('Evening')
 await click('Create playlist')
 await card('Evening').waitFor()
 await click('Tracks')
 await click('Actions for Sketch')
 await p.getByLabel('Add Sketch to playlist').selectOption({label:'Evening'})
 await click('Playlists')
 await card('Evening','1 track').waitFor()
 await snap('playlists')
 await search.fill('other')
 assert.equal(await cards.count(),0)
 await search.fill('even')
 await card('Evening').click()
 assert.ok(await button(p,'Delete playlist').isVisible())
 await p.getByLabel('Collection').selectOption('')
 await search.fill('sketch')
 assert.deepEqual(await titles(),['Sketch'])
 await click('Albums')
 await card('Arc','Kiri').click()
 await click('Delete album')
 await card('Arc','Kiri').waitFor({state:'hidden'})
 await card('Arc','Sora').waitFor()
 await click('Select albums')
 await p.getByRole('checkbox',{name:'Select Winter · Kiri',exact:true}).check()
 await p.getByRole('checkbox',{name:'Select Night Shift · Various Artists',exact:true}).check()
 await click('Delete selected albums (2)')
 await card('Winter').waitFor({state:'hidden'})
 await card('Night Shift').waitFor({state:'hidden'})
 await p.reload()
 await click('Library')
 await card('Arc','Sora').waitFor()
 assert.equal(await card('Arc','Kiri').count(),0)
 assert.equal(await card('Winter').count(),0)
 assert.equal(await card('Night Shift').count(),0)
 assert.deepEqual(errors,[])
 console.log('Grouping, tags, artwork, details, shuffle, delete and persistence passed',sequence)
 await p.close()

 // Measure catalog entry independently of parsing and file selection.
 for(const size of [100,500,1000]){
   const page=await browser.newPage()
   await page.goto(server.url)
   await page.waitForFunction(()=>navigator.serviceWorker.controller && !document.querySelector('input[multiple]').disabled)
   await page.evaluate(size=>new Promise((resolve,reject)=>{
     const open=indexedDB.open('daimaou-audio')
     open.onsuccess=()=>{
       const db=open.result,tx=db.transaction('tracks','readwrite')
       const file=new File(['fixture'],'tone.wav',{type:'audio/wav'})
       for(let i=0;i<size;i++)tx.objectStore('tracks').add({
         id:'t'+i,file,title:'Tone '+i,album:'Volume '+Math.floor(i/5),artist:'Unit '+Math.floor(i/50),
         source:{container:i<5||i%2?'WAVE':'FLAC',duration:1}
       })
       tx.oncomplete=()=>{db.close();resolve()}
       tx.onabort=()=>reject(tx.error)
     }
   }),size)
   await page.context().setOffline(true)
   await page.reload()
   await page.waitForFunction(()=>!document.querySelector('input[multiple]').disabled)
   const start=performance.now()
   await button(page,'Library').click()
   await page.locator('.catalog-card').first().waitFor()
   const ms=Math.round(performance.now()-start)
   const all=page.locator('.catalog-card')
   assert.equal(await all.count(),Math.min(100,size/5))
   if(size>500)await page.locator('.catalog-more').click()
   assert.equal(await all.count(),size/5)
   assert.match(await all.nth(1).innerText(),/mixed/i)
   await page.getByLabel('Format filter').selectOption('FLAC')
   assert.equal(await all.count(),size/5-1)
   await page.getByLabel('Search',{exact:true}).fill('Volume '+(size/5-1))
   assert.equal(await all.count(),1)
   console.log(size,'records',size/5,'albums, open ms',ms)
   await page.close()
 }
}finally{await browser.close();server.close();await rm(root,{recursive:true,force:true})}
