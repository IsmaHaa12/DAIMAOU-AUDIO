import {preferTracks} from './release.fixture.mjs'
import {chromium,firefox,webkit} from 'playwright-core'
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {serve,button,wav} from './release.fixture.mjs'

const root=await mkdtemp(join(tmpdir(),'daimaou-rc2-'))
const server=await serve()
const sample=wav().buffer
function tone(id){
  // One second of mono PCM with a different final sample in each recording.
  const data=Buffer.from(sample.subarray(0,16044))
  data.writeUInt32LE(data.length-8,4)
  data.writeUInt32LE(data.length-44,40)
  data.writeInt16LE(id,data.length-2)
  return data
}
async function fixture(name,count,offset){
  const dir=join(root,name)
  await mkdir(join(dir,'disc'),{recursive:true})
  for(let i=0;i<count;i++)await writeFile(join(i%2?dir:join(dir,'disc'),i+'.wav'),tone(offset+i))
  return dir
}
const mixed=await fixture('Collection',0,0)
await mkdir(join(mixed,'disc','nested'))
await writeFile(join(mixed,'song.wav'),tone(1))
await writeFile(join(mixed,'disc','song.wav'),tone(2))
await writeFile(join(mixed,'disc','nested','copy.wav'),tone(3))
await writeFile(join(mixed,'disc','nested','other.wav'),tone(3))
await writeFile(join(mixed,'booklet.txt'),'This is not audio.')
await writeFile(join(mixed,'bad.wav'),sample.subarray(0,100))
const invalid=await fixture('Documents',0,0)
await writeFile(join(invalid,'notes.txt'),'no music')
const sets=new Map()
for(const count of [100,500,1000])sets.set(count,await fixture('Album'+count,count,2*count+100))
const abortDir=await fixture('Cancel',500,5000)
const quotaDir=await fixture('Quota',40,6000)

async function run(channel){
  const type=channel==='firefox'?firefox:channel==='webkit'?webkit:chromium
  const browser=await type.launch(type===chromium?{channel}:{})
  try{
    const errors=[]
    const p=await browser.newPage()
    await preferTracks(p)
    p.setDefaultTimeout(12000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      window.contexts=0
      if(window.AudioContext)window.AudioContext=class extends AudioContext{
        constructor(...args){super(...args);window.contexts++}
      }
    })
    await p.goto(server.url)
    await p.waitForFunction(()=>navigator.serviceWorker.controller)
    if(type===chromium)await p.context().setOffline(true)
    const click=name=>button(p,name).click()
    const panel=p.locator('.import-progress')
    async function choose(path){
      await click('Import music')
      const picker=p.waitForEvent('filechooser')
      await click('Import folder')
      const file=await picker
      assert.ok(file.isMultiple())
      await file.setFiles(path)
      await panel.waitFor()
    }
    async function result(){
      await panel.getByRole('button',{name:'Close'}).waitFor({timeout:120000})
      return panel.evaluate(el=>Object.fromEntries([...el.querySelectorAll('dl div')].map(d=>[d.firstChild.textContent,+d.lastChild.textContent])))
    }
    const close=()=>panel.getByRole('button',{name:'Close'}).click()
    const rows=()=>p.locator('.library-top h2').textContent()
    await choose(mixed)
    const first=await result()
    console.log(channel,browser.version(),first)
    assert.deepEqual(Object.values(first),[6,4,3,1,2,0])
    assert.equal(await panel.locator('strong').textContent(),'Collection')
    for(const [width,height] of [[320,568],[568,320],[390,844],[768,1024],[1366,768]]){
      await p.setViewportSize({width,height})
      assert.ok(await panel.evaluate(el=>{
        const box=el.getBoundingClientRect()
        return el.scrollWidth<=el.clientWidth && box.left>=0 && box.right<=innerWidth && box.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
      }),width+' dialog overflow')
    }
    await close()
    await choose(mixed)
    assert.deepEqual(Object.values(await result()),[6,4,0,4,2,0])
    await close()
    await choose(invalid)
    assert.deepEqual(Object.values(await result()),[1,0,0,0,1,0])
    await close()
    await p.locator('input[webkitdirectory]').evaluate(el=>el.dispatchEvent(new Event('change',{bubbles:true})))
    assert.equal((await result())['Files found'],0)
    await close()
    await p.reload()
    await click('Library')
    await p.locator('.track').first().waitFor()
    assert.match(await rows(),/\b3$/)
    assert.equal(await p.locator('.track b').getByText('song.wav',{exact:true}).count(),2)
    console.log(channel,'mixed, nested, duplicates, empty selection, responsive and reload OK')
    if(channel==='msedge'){
      await click('Import music')
      const picker=p.waitForEvent('filechooser')
      await click('Import files')
      await (await picker).setFiles(wav('playing.wav'))
      await click('playing.wav')
      await p.waitForFunction(()=>document.querySelector('audio').currentTime>0)
      await p.evaluate(()=>{
        const a=window.original=document.querySelector('audio')
        a.loop=true
        window.interruptions=[]
        for(const event of ['pause','emptied','error'])a.addEventListener(event,()=>window.interruptions.push(event))
      })
      let total=4
      for(const [count,path] of sets){
        const start=performance.now()
        await choose(path)
        if(count===1000){
          await click('Minimize')
          await click('Live Analyzer')
          await p.locator('.music-import .primary').click()
          await panel.waitFor()
        }
        const data=await result()
        console.log(count,'files, ms',Math.round(performance.now()-start),data)
        assert.equal(data.Imported,count)
        total+=count
        await close()
      }
      await click('Library')
      assert.match(await rows(),new RegExp(total+'$'))
      assert.deepEqual(await p.evaluate(()=>[window.original===document.querySelector('audio'),window.original.paused,window.contexts,window.interruptions]),[true,false,1,[]])
      await choose(abortDir)
      await p.waitForFunction(()=>Number(document.querySelector('.import-progress dl div:nth-child(3) dd')?.textContent)>=16)
      await click('Cancel import')
      const stopped=await result()
      console.log('cancel',stopped)
      assert.ok(stopped.Imported>=16 && stopped.Remaining>0)
      total+=stopped.Imported
      await close()
      await p.evaluate(()=>{
        const add=IDBObjectStore.prototype.add
        let writes=0
        IDBObjectStore.prototype.add=function(...args){
          if(this.name==='tracks' && ++writes===22)throw new DOMException('Full','QuotaExceededError')
          return add.apply(this,args)
        }
      })
      await choose(quotaDir)
      const limited=await result()
      assert.equal(limited.Imported,16)
      await panel.getByText(/QuotaExceededError/).waitFor()
      total+=16
      await close()
      await p.reload()
      await click('Library')
      await p.locator('.library-top h2').filter({hasText:String(total)}).waitFor()
      console.log('Playback, cancel and quota atomicity after reload OK',total)
    }
    assert.deepEqual(errors,[])
    const fallback=await browser.newPage({viewport:{width:320,height:568}})
    await preferTracks(fallback)
    await fallback.addInitScript(()=>{delete HTMLInputElement.prototype.webkitdirectory})
    await fallback.goto(server.url)
    await button(fallback,'Import music').click()
    assert.equal(await button(fallback,'Import folder').count(),0)
    const picker=fallback.waitForEvent('filechooser')
    await button(fallback,'Import files').click()
    await (await picker).setFiles([join(mixed,'song.wav'),join(mixed,'disc','nested','other.wav')])
    await fallback.getByRole('button',{name:'Close',exact:true}).and(fallback.locator('.import-progress button')).waitFor()
    const imported=await fallback.locator('.import-progress dl div').evaluateAll(rows=>Object.fromEntries(rows.map(d=>[d.firstChild.textContent,+d.lastChild.textContent])))
    assert.equal(imported.Imported,2)
    assert.equal(imported['Skipped / failed'],0)
    await fallback.locator('.import-progress').getByRole('button',{name:'Close',exact:true}).click()
    await button(fallback,'Library').click()
    await button(fallback,'song.wav').waitFor()
    await button(fallback,'other.wav').waitFor()
    assert.equal(await fallback.locator('.track').count(),2)
    console.log(channel,'fallback multi-file OK')
  }finally{await browser.close()}
}
try{
  for(const channel of (process.env.BROWSERS||'msedge').split(','))await run(channel)
}finally{
  server.close()
  await rm(root,{recursive:true,force:true})
}
