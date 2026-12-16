import {preferTracks} from './release.fixture.mjs'
import {chromium,firefox,webkit,devices} from 'playwright-core'
import {existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {serve,wav,button,upload,navigate} from './release.fixture.mjs'

const routes=['Overview','Library','Now Playing','Live Analyzer','Audio Lab','IEM Profiles']
const targets={msedge:chromium,chrome:chromium,firefox,webkit,Pixel:chromium,iPhone:webkit}
let failures=0
async function run(name,type){
  const upgrade=name==='msedge' && existsSync('.baseline061/index.html')
  const server=await serve(upgrade?'.baseline061':'dist')
  let browser
  try{
    browser=await type.launch(type===chromium?{channel:name==='Pixel'?'chrome':name}:{})
    const ctx=await browser.newContext(name==='Pixel'?devices['Pixel 7']:name==='iPhone'?devices['iPhone 13']:{})
    await preferTracks(ctx)
    let p=await ctx.newPage()
    ctx.setDefaultTimeout(12000)
    p.setDefaultTimeout(12000)
    const errors=[]
    ctx.on('page',tab=>{
      tab.on('pageerror',e=>errors.push(e.message))
    })
    ctx.on('response',res=>{
      if(res.status()>=400 && new URL(res.url()).pathname!=='/favicon.ico')errors.push(res.status()+' '+res.url())
    })
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(server.url)
    const click=async label=>routes.includes(label)?navigate(p,label):button(p,label).click()
    const imported=async()=>{
      await upload(p).setInputFiles(wav())
      await button(p,'sample.wav').waitFor()
    }
    if(upgrade){
      await p.waitForFunction(()=>navigator.serviceWorker.controller)
      await imported()
      await p.getByRole('button',{name:'Audio Lab',exact:true}).click()
      await click('Bass')
      await p.locator('.saved summary').click()
      await p.getByLabel('Preset name').fill('Legacy bass')
      await click('Save preset')
      await button(p,'Legacy bass').waitFor()
      server.upgrade()
      await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()})
      await p.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting)
      // Observe activation from outside scope, without opening a new legacy client.
      const monitor=await ctx.newPage()
      await monitor.goto(new URL('/control',server.url).href)
      await p.close()
      await monitor.waitForFunction(async url=>{
        const reg=await navigator.serviceWorker.getRegistration(url)
        return reg?.active?.state==='activated' && !reg.waiting && !(await caches.keys()).includes('daimaou-v061')
      },server.url)
      p=await ctx.newPage()
      await p.goto(server.url)
      await click('Audio Lab')
      await p.locator('.saved summary').click()
      await click('Legacy bass')
      assert.equal(await p.getByLabel('Preamp',{exact:true}).inputValue(),'-6')
      await click('Library')
      await button(p,'sample.wav').waitFor()
      const keys=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('daimaou-audio')
        open.onerror=()=>reject(open.error)
        open.onsuccess=()=>{
          const db=open.result
          const ids=db.transaction('tracks').objectStore('tracks').getAllKeys()
          ids.onsuccess=()=>resolve(ids.result)
          ids.onerror=()=>reject(ids.error)
          db.close()
        }
      }))
      const before=await keys()
      assert.equal(before.length,1)
      await upload(p).setInputFiles(wav('renamed.wav'))
      await p.getByText('Imported 0 \u00b7 Duplicates skipped 1',{exact:true}).waitFor()
      assert.deepEqual(await keys(),before)
      console.log('Upgrade preserved original track ID and preset, skipped renamed legacy copy')
    }
    const api=await p.evaluate(()=>{
      const audio=new Audio()
      return {audio:!!window.AudioContext,worklet:!!window.AudioWorkletNode,db:!!window.indexedDB,media:!!navigator.mediaSession,fullscreen:!!document.fullscreenEnabled,sw:!!navigator.serviceWorker,
        codecs:['wav','mpeg','flac','ogg','mp4'].map(f=>audio.canPlayType('audio/'+f))}
    })
    console.log(name,browser.version(),api)
    if(api.sw){
      await p.waitForFunction(()=>navigator.serviceWorker.controller)
      if(type===chromium){
        await ctx.setOffline(true)
        await p.reload()
      }
    }
    if(!upgrade)await imported()
    else await click('Library')
    await click('sample.wav')
    if(!api.audio){
      await p.waitForTimeout(1800)
      console.log('Media element fallback',await p.locator('audio').evaluate(a=>({time:a.currentTime,error:a.error?.message,ready:a.readyState})))
      console.log('Notice',await p.locator('.error').allTextContents())
    }else await p.waitForFunction(()=>document.querySelector('audio').currentTime>0)
    await click('Audio Lab')
    await button(p,'Bass').waitFor()
    if(api.worklet)await p.waitForFunction(()=>document.querySelector('.lab .peak')?.textContent.includes('dBFS'))
    await click('Now Playing')
    await p.getByRole('button',{name:'Signal path',exact:true}).click()
    await p.locator('.signal').waitFor()
    await click('Fullscreen')
    await click('Exit fullscreen')
    await click('Live Analyzer')
    await p.locator('.scope canvas').waitFor()
    await click('IEM Profiles')
    if(!api.audio && await p.getByText('Session only',{exact:true}).count()){
      console.log(name,'PARTIAL: no Web Audio, storage fallback, verified workspace navigation')
      assert.deepEqual(errors,[])
      return
    }
    await click('Add IEM')
    await p.locator('dialog[open]').waitFor()
    await click('Close editor')
    await click('Overview')
    if(await p.getByText('Session only',{exact:true}).count()){
      assert.deepEqual(errors,[])
      console.log(name,'session fallback only, persistence unavailable')
      return
    }
    await p.reload()
    await click('Library')
    await button(p,'sample.wav').waitFor()
    if(name==='msedge'){
      const client=await ctx.newCDPSession(p)
      const {errors:manifestErrors}=await client.send('Page.getAppManifest')
      assert.deepEqual(manifestErrors,[])
      console.log('installability',await client.send('Page.getInstallabilityErrors'))
      const manifest=JSON.parse(readFileSync('dist/manifest.webmanifest','utf8'))
      assert.equal(manifest.display,'standalone')
      for(const icon of manifest.icons){
        const data=readFileSync('dist/'+icon.src)
        assert.equal(data.readUInt32BE(16)+'x'+data.readUInt32BE(20),icon.sizes)
      }
      await p.evaluate(readFileSync('node_modules/axe-core/axe.min.js','utf8'))
      const issues=new Set()
      for(const route of [...routes,'Add IEM']){
        await click(route)
        await p.waitForTimeout(250)
        const findings=await p.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,html:n.html,summary:n.failureSummary}))})))
        for(const finding of findings){
          console.log('axe violation',route,JSON.stringify(finding))
          for(const node of finding.nodes)issues.add(finding.id+' '+node.target.join(' '))
        }
      }
      console.log('axe', [...issues])
      await p.keyboard.press('Escape')
      await upload(p).setInputFiles({name:'bad.wav',mimeType:'audio/wav',buffer:Buffer.from('invalid')})
      await p.getByText(/Invalid or over/).waitFor()
      await click('Now Playing')
      await p.getByRole('button',{name:'Lyrics',exact:true}).click()
      const text='<img src=x onerror=alert(1)>'
      await p.getByLabel('Import lyrics').setInputFiles({name:'literal.txt',mimeType:'text/plain',buffer:Buffer.from(text)})
      await p.getByText(text,{exact:true}).waitFor()
      assert.equal(await p.locator('.lyrics img').count(),0)
      await p.evaluate(()=>{
        IDBObjectStore.prototype.add=function(){throw new DOMException('Simulated quota','QuotaExceededError')}
      })
      const quota=wav('quota.wav')
      quota.buffer.writeInt16LE(123,44)
      await upload(p).setInputFiles(quota)
      await p.getByText(/QuotaExceededError/).waitFor()
      await button(p,'sample.wav').waitFor()
      assert.equal(await button(p,'quota.wav').count(),0)
      assert.equal(issues.size,0)
    }
    assert.deepEqual(errors,[])
    console.log(name,'subpath passed')
  }finally{await browser?.close();server.close()}
}
for(const name of (process.env.BROWSERS||'msedge').split(',')){
  try{await run(name,targets[name])}catch(e){console.error(name,e);failures++}
}
process.exitCode=failures?1:0
