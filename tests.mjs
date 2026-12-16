import {preferTracks} from './release.fixture.mjs'
import {navigate,button as findButton} from './release.fixture.mjs'
import {obsidian} from './obsidian.test.mjs'
import {phase5} from './phase5.test.mjs'
import { phase4 } from './phase4.test.mjs'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright-core'

const server = await preview({preview:{host:'127.0.0.1',port:4173}})
let browser
try {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'})
  await obsidian(browser,server.resolvedUrls.local[0],process.argv[2])
  if(process.argv[2]!=='shell'){
  await phase5(browser,server.resolvedUrls.local[0])
  const page = await browser.newPage()
  await preferTracks(page)
  await page.addInitScript(()=>{
    window.contexts = []
    window.actions = {}
    const session = navigator.mediaSession
    if (session) {
      const register = session.setActionHandler.bind(session)
      session.setActionHandler = (action,handler)=>{
        register(action,handler)
        window.actions[action] = handler
      }
    }
    window.sources = 0
    window.outputs = 0
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function(dest,...args){
      if (dest===this.context.destination && this.context instanceof AudioContext) {
        window.outputs++
        window.outputNode = this
      }
      return connect.call(this,dest,...args)
    }
    window.AudioContext = class extends AudioContext {
      constructor(...args){super(...(sessionStorage.rate?[{sampleRate:Number(sessionStorage.rate)}]:args)); window.contexts.push(this)}
      createMediaElementSource(el){window.sources++; return window.inputNode=super.createMediaElementSource(el)}
    }
  })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const button = name => findButton(page,name)
  await page.goto(server.resolvedUrls.local[0])
  await navigate(page,'Audio Lab')

  await button('Bass').click()
  assert.equal(await page.getByLabel('31 Hz gain',{exact:true}).inputValue(),'6')
  assert.equal(await page.getByLabel('Preamp',{exact:true}).inputValue(),'-6')
  await button('EQ ON').click()
  assert.ok(await page.getByLabel('31 Hz gain',{exact:true}).isDisabled())
  await button('EQ OFF').click()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.context().setOffline(true)
  await page.reload()
  await navigate(page,'Audio Lab')
  await button('Flat').click()
  console.log('EQ and offline shell passed')
  const wav = Buffer.alloc(32044)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length-8,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(8000,24)
  wav.writeUInt32LE(16000,28)
  wav.writeUInt16LE(2,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(32000,40)
  for(let i=44;i<wav.length;i+=2) wav.writeInt16LE(5000*Math.sin(i/6),i)
  const file = name => {
    const buffer=Buffer.from(wav)
    // Distinct recordings, even when the duration and container are identical.
    if(name==='Beta.wav')buffer.writeInt16LE(1234,44)
    return {name,mimeType:'audio/wav',buffer}
  }
  await page.locator('input[type=file][multiple]:not([webkitdirectory]):enabled').setInputFiles([file('Alpha.wav'),file('Beta.wav')])
  await button('Beta.wav').click()
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 0)
  await button('Pause').click()
  await page.waitForFunction(()=>document.querySelector('audio').paused)

  await page.getByLabel('Seek').press('ArrowRight')
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>=0.1)

  assert.ok(await page.locator('audio').evaluate(el=>el.paused && el.currentTime>0))
  await button('Mute').click()
  assert.ok(await page.locator('audio').evaluate(el=>el.muted))
  await button('Unmute').click()
  await button('Play').click()
  await button('Previous').click()

  await page.waitForFunction(() => document.querySelector('.summary').textContent.startsWith('Alpha.wav'))
  await page.getByLabel('Search').fill('beta')
  assert.equal(await page.locator('.track').count(),1)
  await page.getByLabel('Playlist name').fill('Mix')
  await button('Create playlist').click()
  await button('Actions for Beta.wav').click()
  await page.getByLabel('Add Beta.wav to playlist').selectOption({label:'Mix'})
  await page.locator('input[type=file][multiple]:not([webkitdirectory]):enabled').waitFor({state:'attached'})
  await page.reload()
  await navigate(page,'Library')
  await page.getByLabel('Collection').selectOption({label:'Mix'})
  await button('Beta.wav').click()
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 0)
  assert.equal(await page.locator('.track').count(),1)
  await page.setViewportSize({width:360,height:800})
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await button('Actions for Beta.wav').click()
  await button('Remove').click()
  await page.getByText('Add songs from All tracks.').waitFor()
  page.on('dialog',dialog => dialog.accept())
  await button('Delete playlist').click()
  await page.locator('.row').first().getByRole('button',{name:/Actions for/}).click()
  await button('Delete').click()
  await page.getByText('Songs · 1').waitFor()
  await page.reload()
  await navigate(page,'Library')
  await page.getByText('Songs · 1').waitFor()
  console.log('Offline WAV playback, search, playlists, mobile width and persistence passed')
  // WAV with an embedded ID3v2.3 title and front cover.
  const frame = (key,data) => {
    const header = Buffer.alloc(10)
    header.write(key)
    header.writeUInt32BE(data.length,4)
    return Buffer.concat([header,data])
  }
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
  const tags = Buffer.concat([frame('TIT2',Buffer.from('\0Night')),
    frame('TPE1',Buffer.from('\0IsmaHaa')),frame('TALB',Buffer.from('\0Orbit')),
    frame('USLT',Buffer.from('\0eng\0Embedded verse')),
    frame('APIC',Buffer.concat([Buffer.from('\0image/png\0\x03\0'),png]))])
  const chunk = Buffer.alloc(18)
  chunk.write('id3 ')
  chunk.writeUInt32LE(tags.length+10,4)
  chunk.write('ID3\x03',8)
  chunk[16] = tags.length >> 7
  chunk[17] = tags.length & 127
  const tagged = Buffer.concat([wav,chunk,tags,Buffer.alloc(tags.length%2)])
  tagged.writeUInt32LE(tagged.length-8,4)
  const sample = {...file('sample.wav'),buffer:tagged}
  await page.locator('input[type=file][multiple]:not([webkitdirectory]):enabled').evaluate((input,bytes) => {
    const transfer = new DataTransfer()
    const song = new File([new Uint8Array(bytes)],'sample.wav',{type:'audio/wav'})
    transfer.items.add(song)
    transfer.items.add(song)
    input.files = transfer.files
    input.dispatchEvent(new Event('change',{bubbles:true}))
  },Array.from(sample.buffer))
  await page.getByText('Imported 1 · Duplicates skipped 1').waitFor()
  await page.locator('.track').filter({hasText:'Night'}).click()
  await navigate(page,'Now Playing')
  await page.locator('p').getByText('IsmaHaa · Orbit').waitFor()
  await page.waitForFunction(() => document.querySelector('.art')?.naturalWidth === 1)
  await page.getByRole('button',{name:'Lyrics',exact:true}).click()
  await page.getByText('Embedded verse').waitFor()
  console.log('Metadata, embedded lyrics, artwork and duplicate detection passed')
  await page.evaluate(async ()=>{
    const audio = document.querySelector('audio')
    audio.loop = true
    audio.playbackRate = 0.5
    await audio.play()
    window.original = {audio, src:audio.src, context:window.contexts[0], pauses:0}
    audio.addEventListener('pause',()=>window.original.pauses++)
  })
  const phones = [[320,568],[360,800],[375,667],[390,844],[414,896],[430,932]]
  for (const [w,h] of [...phones,[768,1024],[900,1440]]) {
    for (const [width,height] of [[w,h],[h,w]]) {
      await page.setViewportSize({width,height})
      const mobile = w<=430
      for (const name of ['Library','Now Playing','Audio Lab']) {
        await navigate(page,name)
        const target = name==='Audio Lab'?'.pre':name==='Library'?'.row:last-child':'.volume'
        await page.locator(target).scrollIntoViewIfNeeded()
        if (name==='Audio Lab' && mobile) await page.locator('.pre').evaluate(el=>el.scrollIntoView({block:'center'}))
        const failures = await page.evaluate(({mobile,name,target})=>{
          const q = s=>document.querySelector(s)
          const rect = s=>q(s).getBoundingClientRect()
          const issues = []
          const check = (ok,msg)=>{if(!ok) issues.push(msg)}
          const {audio,src,context,pauses} = window.original
          check(q('audio')===audio && audio.src===src && !audio.paused && !pauses,'audio interrupted')
          check(window.contexts.length===1 && context===window.contexts[0] && context.state==='running','context changed')
          check(document.documentElement.scrollWidth<=innerWidth,'page overflow')
          if(!mobile) return issues
          const area = q('.scroll-area')
          check(area.scrollWidth<=area.clientWidth,'scroll area overflow')
          const inline = name==='Now Playing'
          check(!!q('.player-bar')!==inline,'mini visibility')
          check(rect(target).bottom<=rect('.scroll-area').bottom+1 && rect(target).top>=-1,'unreachable '+target)
          check(inline ? getComputedStyle(q('nav')).display==='none' : rect('nav').bottom<=innerHeight+1 && rect('footer').bottom<=rect('nav').top+1,'nav overlap')
          if(inline){
            check(!!q('.now .integrated') && !q('.summary'),'integrated controls')
            check(rect('.art').bottom<=rect('.integrated').top+1 || rect('.art').right<=rect('.integrated').left,'art overlap')
          }else{
            const thumb=rect('.summary .thumbnail')
            check(thumb.width===44 && thumb.height===44 && thumb.right<=rect('.transport').left,'thumbnail sizing')
            check(rect('.scroll-area').bottom<=rect('footer').top+1,'content overlap')
          }
          if(name==='Library'){
            check(!!q('.track .thumbnail') && q('.selected .track small')?.textContent==='IsmaHaa','track details')
            for(const input of document.querySelectorAll('.tools input')){
              check(input.clientWidth>=235 && input.scrollWidth<=input.clientWidth+1,'input clipped')
            }
          }
          // Compare painted rectangles. Content outside the scrollport is clipped.
          const controls = [...document.querySelectorAll('button,input,select')].map(el=>{
            const r=el.getBoundingClientRect()
            const bottom=area.contains(el)?Math.min(r.bottom,area.getBoundingClientRect().bottom):r.bottom
            return {left:r.left,right:r.right,top:Math.max(r.top,0),bottom,label:el.ariaLabel||el.textContent.slice(0,15)}
          }).filter(r=>r.right>r.left && r.bottom>r.top)
          controls.forEach((r,i)=>{
            check(r.left>=-1 && r.right<=innerWidth+1,'control outside viewport')
            for(const b of controls.slice(i+1)){
              check(r.right<=b.left+1 || b.right<=r.left+1 || r.bottom<=b.top+1 || b.bottom<=r.top+1,'overlapping '+r.label+' / '+b.label)
            }
          })
          return issues
        },{mobile,name,target})
        assert.deepEqual(failures,[],name+' '+width+'x'+height+' '+failures.join(', '))
      }
    }
    console.log('Portrait + landscape passed',w,h)
  }

  await button('Bass').click()
  await page.waitForFunction(()=> {
    const points=document.querySelector('.chart polyline').points
    return points.length===301 && Math.abs(points[20].y-points[220].y)>10
  })
  await page.getByLabel('31 Hz gain',{exact:true}).press('ArrowUp')
  assert.equal(await page.getByLabel('31 Hz gain',{exact:true}).inputValue(),'7')
  console.log('Custom controls, responsive pages, response curve and keyboard passed')
  // Use a sinusoid on an exact log-axis sample. Measure the real output independently
  // from the graph, before the destination converts to device format.
  // Avoid resampling and a non-periodic loop seam during real media playback.
  const rate=await page.evaluate(()=>window.contexts[0].sampleRate)
  const tone = Buffer.alloc(44+2*rate*90)
  wav.copy(tone,0,0,44)
  tone.writeUInt32LE(rate,24)
  tone.writeUInt32LE(rate*2,28)
  tone.writeUInt32LE(tone.length-8,4)
  tone.writeUInt32LE(tone.length-44,40)
  const frequency = 20*10**1.7
  for(let i=44;i<tone.length;i+=2)
    tone.writeInt16LE(16384*Math.sin(Math.PI*frequency*(i-44)/rate),i)
  await page.locator('input[type=file][multiple]:not([webkitdirectory]):enabled').setInputFiles({...file('Tone.wav'),buffer:tone})
  await page.locator('audio').evaluate(el=>{el.playbackRate=1;el.loop=false})
  await button('Tone.wav').click()
  await navigate(page,'Audio Lab')
  await button('Flat').click()
  await page.waitForFunction(()=>document.querySelector('.peak').textContent.includes('dBFS'))
  await page.evaluate(async ()=>{
    const audio=document.querySelector('audio')
    audio.playbackRate=1
    audio.loop=false
    window.events=[]
    for(const name of ['pause','play','emptied','waiting','seeking','ended'])
      audio.addEventListener(name,()=>window.events.push(name))
    const ctx=window.contexts[0]
    const analyzer=ctx.createAnalyser()
    analyzer.fftSize=4096
    window.outputNode.connect(analyzer)
    window.measureGain=()=>{
      const signal=new Float32Array(analyzer.fftSize)
      analyzer.getFloatTimeDomainData(signal)
      const rms=Math.sqrt(signal.reduce((sum,x)=>sum+x*x,0)/signal.length)
      const actual=20*Math.log10(rms*Math.SQRT2/0.5)
      const labels=[...document.querySelectorAll('.chart i b')].map(b=>Number(b.textContent))
      const y=document.querySelector('.chart polyline').points[170].y
      return {actual,chart:labels[0]-(labels[0]-labels.at(-1))*y/100}
    }
  })
  const verifyGain=async expected=>{
    await page.waitForFunction(value=>{
      const {actual,chart}=window.measureGain()
      return Math.abs(actual-value)<0.15 && Math.abs(actual-chart)<0.15
    },expected)
    console.log('Gain dB',await page.evaluate(()=>window.measureGain()))
  }
  await verifyGain(0)
  const band=page.getByLabel('1000 Hz gain',{exact:true})
  const pre=page.getByLabel('Preamp',{exact:true})
  await band.press('End')
  await page.locator('.peak[data-clip=true]').waitFor()
  await verifyGain(12)
  await pre.press('Home')
  await verifyGain(-12)
  await page.locator('.peak[data-clip=false]').waitFor()
  await button('EQ ON').click()
  await verifyGain(-24)
  await button('EQ OFF').click()
  await verifyGain(-12)
  await page.locator('.saved summary').click()
  await page.getByLabel('Preset name').fill('Studio')
  await button('Save preset').click()
  await button('Vocal').click()
  await button('Save preset').click()
  // A test-only worklet checks every output block during a rapid series of changes.
  // For a sinusoid, the second-order prediction residual is nearly zero. Discontinuities
  // or abrupt changes produce a large residual even if the media playhead keeps moving.
  await page.evaluate(async hz=>{
    const code = `
      class Probe extends AudioWorkletProcessor {
        constructor(){
          super()
          this.factor=2*Math.cos(2*Math.PI*${hz}/sampleRate)
          this.port.onmessage=({data})=>{
            if(data==='reset') this.reset()
            else this.finish=currentFrame+Math.ceil(sampleRate*0.12)
          }
          this.stats=null
        }
        reset(){
          this.stats=[0,1].map(()=>({a:0,b:0,n:0,quiet:0,max:0,at:null}))
          this.blocks=this.gaps=this.clockRounding=0
          this.next=this.finish=null
          this.gapDetails=[]
        }
        process(inputs){
          if(!this.stats) return true
          // currentFrame may truncate a floating-point time by one sample.
          if(this.next!==null && currentFrame!==this.next){
            if(Math.abs(currentFrame-this.next)===1) this.clockRounding++
            else {
              this.gaps++
              if(this.gapDetails.length<64)this.gapDetails.push({block:this.blocks,expected:this.next,actual:currentFrame,delta:currentFrame-this.next,outputLength:inputs[0][0]?.length??0,sourceLength:inputs[1][0]?.length??0})
            }
          }
          this.next=currentFrame+(inputs[0][0]?.length ?? inputs[1][0]?.length ?? 128)
          for(let i=0;i<2;i++){
            const s=this.stats[i], channel=inputs[i][0]
            if(!channel){s.quiet++;continue}
            let peak=0
            for(const x of channel){
              if(!Number.isFinite(x)) throw new Error("Non-finite sample")
              if(s.n>=2){
                const error=Math.abs(x-this.factor*s.a+s.b)
                if(error>s.max){s.max=error;s.at=s.n}
              }
              s.n++
              s.b=s.a
              s.a=x
              peak=Math.max(peak,Math.abs(x))
            }
            if(peak<0.001) s.quiet++
          }
          if(++this.blocks===1) this.port.postMessage('ready')
          if(this.finish!==null && currentFrame>=this.finish){
            const [out,source]=this.stats
            this.port.postMessage([this.blocks,out.quiet,out.max,
              {frame:out.at,sourceFrame:source.at,sourceMax:source.max,sourceQuiet:source.quiet,gaps:this.gaps,clockRounding:this.clockRounding,gapDetails:this.gapDetails}])
            this.finish=null
          }
          return true
        }
      }
      registerProcessor('continuity-probe',Probe)`
    // Inject the probe into this disposable browser's offline cache under a same-origin URL.
    const url=new URL('./continuity-probe.js',document.baseURI).href
    const key=(await caches.keys()).find(k=>k.startsWith('daimaou:'))
    const cache=await caches.open(key)
    await cache.put(url,new Response(code,{headers:{'Content-Type':'text/javascript'}}))
    const ctx=window.contexts[0]
    await ctx.audioWorklet.addModule(url)
    await cache.delete(url)
    const probe=window.probe=new AudioWorkletNode(ctx,'continuity-probe',{numberOfInputs:2,numberOfOutputs:0})
    // Arm before the first UI action and include six smoothing time constants after the last.
    window.readProbe=command=>new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('No worklet response: '+command)),5000)
      probe.port.onmessage=({data})=>{clearTimeout(timer);resolve(data)}
      if(command) probe.port.postMessage(command)
    })
    window.outputNode.connect(probe,0,0)
    window.inputNode.connect(probe,0,1)
    await window.readProbe('reset')
  },frequency)
  for(let i=0;i<12;i++) await button(i%2?'Bass':'V-shape').click()
  const continuity=await page.evaluate(()=>window.readProbe('stats'))
  console.log('Blocks, silent blocks, max prediction residual',continuity)
  assert.equal(continuity[3].gaps,0)
  assert.equal(continuity[3].sourceQuiet,0)
  assert.ok(continuity[3].sourceMax<0.01)
  assert.ok(continuity[0]>20 && continuity[1]===0 && continuity[2]<0.01)
  assert.deepEqual(await page.evaluate(()=>[window.sources,window.outputs,window.events]),[1,1,[]])
  await button('Studio').click()
  assert.equal(await pre.inputValue(),'-4')
  assert.equal(await band.inputValue(),'4')
  // Independent peaking-biquad transfer function evaluated on the unit circle.
  await page.waitForTimeout(450)
  const maxError=await page.evaluate(()=>{
    const rate=window.contexts[0].sampleRate
    const bands=[31,62,125,250,500,1000,2000,4000,8000,16000]
    const gains=[-2,-2,0,1,2,4,3,1,0,0]
    const labels=[...document.querySelectorAll('.chart i b')].map(b=>Number(b.textContent))
    const points=document.querySelector('.chart polyline').points
    const w=f=>2*Math.PI*f/rate
    const errors=[]
    for(let i=0;i<=300;i++){
      const omega=w(20*10**(i/100))
      let db=-4
      bands.forEach((center,j)=>{
        const alpha=Math.sin(w(center))/(2*1.4)
        const A=10**(gains[j]/40)
        const real=Math.cos(omega)-Math.cos(w(center))
        const imag=alpha*Math.sin(omega)
        db+=20*Math.log10(Math.hypot(real,imag*A)/Math.hypot(real,imag/A))
      })
      const chart=labels[0]-(labels[0]-labels.at(-1))*points[i].y/100
      errors.push(Math.abs(chart-db))
    }
    return Math.max(...errors)
  })
  console.log('301-point maximum response error (dB)',maxError)
  assert.ok(maxError<0.05)
  await phase4(page)
  assert.equal(await page.evaluate(()=>navigator.mediaSession.metadata.title),'Tone.wav')
  await page.evaluate(()=>window.actions.pause())
  await page.waitForFunction(()=>document.querySelector('audio').paused)
  await page.evaluate(()=>window.actions.seekto({seekTime:5}))
  assert.equal(await page.locator('audio').evaluate(el=>el.currentTime),5)
  await page.evaluate(()=>window.actions.play())
  await page.waitForFunction(()=>!document.querySelector('audio').paused)
  await page.evaluate(()=>window.actions.previoustrack())
  await page.waitForFunction(()=>navigator.mediaSession.metadata.title!=='Tone.wav')
  await page.evaluate(()=>window.actions.nexttrack())
  await page.waitForFunction(()=>navigator.mediaSession.metadata.title==='Tone.wav')
  await page.reload()
  await navigate(page,'Audio Lab')
  await page.locator('.saved summary').click()
  await button('Studio').click()
  assert.equal(await pre.inputValue(),'-4')
  await button('Delete preset Studio').click()
  assert.equal(await button('Studio').count(),0)
  await button('Parametric EQ').click()
  await page.locator('.saved summary').click()
  await button('Headphones').click()
  assert.equal(await page.locator('.filter-row').count(),6)
  await button('Delete preset Headphones').click()
  console.log('Signal, clip hold, preset CRUD, single playback path and Media Session passed')
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'mediaSession',{value:undefined})
    Object.defineProperty(AudioContext.prototype,'audioWorklet',{value:undefined})
  })
  await page.reload()
  await navigate(page,'Library')
  await button('Tone.wav').click()
  await navigate(page,'Audio Lab')
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>0)
  await page.getByText('Peak Unavailable').waitFor()
  await button('Bass').click()
  assert.ok(await page.locator('audio').evaluate(el=>!el.paused))
  console.log('Playback without AudioWorklet or Media Session passed')
  await page.evaluate(()=>sessionStorage.rate='32000')
  await page.reload()
  await navigate(page,'Library')
  await button('Tone.wav').click()
  await navigate(page,'Audio Lab')
  await page.waitForFunction(()=>window.contexts[0]?.sampleRate===32000 && !document.querySelector('audio').paused)
  await button('Parametric EQ').click()
  await page.getByLabel('Import EQ preset').setInputFiles({
    name:'nyquist.txt',mimeType:'text/plain',buffer:Buffer.from('Filter 1: ON PK Fc 16000 Hz Gain 2 dB Q 1')})
  await page.getByText(/Line 1 .*Nyquist limit/).waitFor()
  assert.ok(await button('Apply import').isDisabled())
  await page.evaluate(()=>sessionStorage.removeItem('rate'))
  console.log('32 kHz Nyquist rejection passed')
  assert.deepEqual(errors,[])
  }
} finally {
  await browser?.close()
  server.httpServer.close()
}



