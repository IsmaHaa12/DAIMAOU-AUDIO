import {preferTracks} from './release.fixture.mjs'
import {chromium} from 'playwright-core'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {serve,button,upload,wav} from './release.fixture.mjs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
for(const dir of ['.baseline061','dist'].filter(d=>existsSync(d))){
  const server=await serve(dir)
  try{
    const files=readdirSync(dir+'/assets').filter(x=>x.endsWith('.js'))
    const bytes=list=>list.reduce(([raw,gz],file)=>{
      const data=readFileSync(dir+'/assets/'+file)
      return [raw+data.length,gz+gzipSync(data).length]
    },[0,0])
    console.log(dir,'entry,total',bytes(files.filter(f=>readFileSync(dir+'/index.html','utf8').includes(f))),bytes(files))
    const samples=[]
    for(let i=0;i<5;i++){
      const page=await browser.newPage()
      await page.goto(server.url)
      await upload(page).waitFor({state:'attached'})
      await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length)
      samples.push(await page.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0].startTime))
      await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
      await page.close()
    }
    console.log('FCP ms',samples.sort((a,b)=>a-b))
    const p=await browser.newPage()
    await preferTracks(p)
    const cdp=await p.context().newCDPSession(p)
    await cdp.send('Performance.enable')
    const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
    await p.addInitScript(()=>{
      window.contexts=0
      window.AudioContext=class extends AudioContext{constructor(...args){super(...args);window.contexts++}}
      const urls=window.urls=new Set()
      const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL)
      URL.createObjectURL=x=>{const url=create(x);urls.add(url);return url}
      URL.revokeObjectURL=x=>{urls.delete(x);revoke(x)}
    })
    await p.goto(server.url)
    let start=0
    for(const size of [100,500,1000]){
      const time=performance.now()
      await upload(p).evaluate((el,{start,size,data})=>{
        const dt=new DataTransfer(),bytes=Uint8Array.from(data)
        for(let i=start;i<size;i++){
          new DataView(bytes.buffer).setUint16(44,i,true)
          dt.items.add(new File([bytes],'tone-'+i+'.wav',{type:'audio/wav'}))
        }
        el.files=dt.files
        el.dispatchEvent(new Event('change',{bubbles:true}))
      },{start,size,data:[...wav().buffer]})
      await p.getByText('Imported '+(size-start)+' ',{exact:false}).first().waitFor({timeout:120000})
      const imported=Math.round(performance.now()-time)
      const search=p.getByLabel('Search',{exact:true})
      const t=performance.now()
      await search.fill('tone-'+(size-1)+'.wav')
      await button(p,'tone-'+(size-1)+'.wav').waitFor()
      const latency=Math.round(performance.now()-t)
      await search.fill('')
      await cdp.send('HeapProfiler.collectGarbage')
      const m=await metrics()
      console.log({size,imported,latency,heapMB:m.JSHeapUsedSize/1e6,nodes:m.Nodes,listeners:m.JSEventListeners})
      start=size
    }
    if(dir==='dist'){
      await button(p,'tone-0.wav').click()
      const audio=p.locator('audio')
      await audio.evaluate(a=>a.loop=true)
      for(let i=1;i<=60;i++){
        await button(p,'tone-'+i+'.wav').click()
        await p.waitForFunction(()=>!document.querySelector('audio').paused)
      }
      for(const page of ['Live Analyzer','IEM Profiles']){
        await button(p,page).click()
        await p.waitForTimeout(800)
        await cdp.send('HeapProfiler.collectGarbage')
        const before=await metrics()
        const seconds=Number(process.env.SOAK_SECONDS||60)
        await p.waitForTimeout(seconds*1000)
        await cdp.send('HeapProfiler.collectGarbage')
        const after=await metrics()
        const state=await audio.evaluate(a=>[a.paused,window.contexts,window.urls.size])
        console.log(page,seconds,'renderer task s',after.TaskDuration-before.TaskDuration,'heap MB',before.JSHeapUsedSize/1e6,after.JSHeapUsedSize/1e6,'listeners',before.JSEventListeners,after.JSEventListeners,state)
        assert.deepEqual(state,[false,1,1])
      }
    }
    await p.close()
  }finally{server.close()}
}
}finally{await browser.close()}
