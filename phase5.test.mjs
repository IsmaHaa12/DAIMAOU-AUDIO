import {preferTracks} from './release.fixture.mjs'
import {navigate,button as findButton} from './release.fixture.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

function stereo(){
  const wav=Buffer.alloc(44+48000*4*30)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length-8,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(2,22)
  wav.writeUInt32LE(48000,24)
  wav.writeUInt32LE(192000,28)
  wav.writeUInt16LE(4,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(wav.length-44,40)
  for(let i=44;i<wav.length;i+=4){
    const t=(i-44)/4/48000
    wav.writeInt16LE(16384*Math.sin(2*Math.PI*750*t),i)
    wav.writeInt16LE(8192*Math.sin(2*Math.PI*1500*t),i+2)
  }
  return wav
}

export async function phase5(browser,url){
  const page=await browser.newPage()
  await preferTracks(page)
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const button=name=>findButton(page,name)
  const field=name=>page.getByLabel(name,{exact:true})
  const upload=(label,name,value,mimeType='text/plain')=>field(label).setInputFiles({name,mimeType,buffer:Buffer.from(value)})
  const audio=page.locator('audio')
  await page.addInitScript(()=>{
    window.framesDrawn=0
    window.contexts=[]
    window.AudioContext=class extends AudioContext{
      constructor(){super({sampleRate:44100});window.contexts.push(this)}
    }
    const clear=CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
      window.framesDrawn++
      return clear.apply(this,args)
    }
  })
  // Seed the v1 schema at the same origin before starting the app.
  await page.goto(url+'manifest.webmanifest')
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('daimaou-audio',1)
    request.onupgradeneeded=()=>{
      const db=request.result
      db.createObjectStore('tracks',{keyPath:'id'}).put({id:'legacy',title:'Legacy',artist:'',album:'',
        file:new File(['x'],'old.wav',{type:'audio/wav'})})
      db.createObjectStore('lists',{keyPath:'id'}).put({id:'old',name:'Retained',ids:['legacy']})
    }
    request.onsuccess=()=>{request.result.close();resolve()}
    request.onerror=()=>reject(request.error)
  }))
  await page.goto(url)
  await navigate(page,'Library')
  await page.getByRole('button',{name:/^Legacy\b/}).waitFor()
  await field('Collection').selectOption({label:'Retained'})
  assert.equal(await page.locator('.track').count(),1)
  await page.waitForFunction(()=>navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.locator('input[type=file][multiple]:not([webkitdirectory]):enabled').setInputFiles({name:'Stereo.wav',mimeType:'audio/wav',buffer:stereo()})
  await button('Stereo.wav').click()
  await button('Pause').waitFor()
  await audio.evaluate(el=>{
    el.loop=true
    window.song=el
    window.interruptions=[]
    for(const type of ['pause','waiting','emptied']) el.addEventListener(type,()=>window.interruptions.push(type))
  })
  await navigate(page,'Audio Lab')
  await navigate(page,'Live Analyzer')
  await field('Signal tap').selectOption('pre')
  await page.locator('canvas').scrollIntoViewIfNeeded()
  const levels=async (left,right)=>{
    await page.waitForFunction(([a,b])=>{
      const read=document.querySelector('.readings').textContent
      const rms=[...read.matchAll(/RMS (-?[\d.]+)/g)].map(m=>Number(m[1]))
      const bins=[...read.matchAll(/(\d+) Hz/g)].map(m=>Number(m[1]))
      return Math.abs(rms[0]-a)<0.3 && Math.abs(rms[1]-b)<0.3 &&
        Math.abs(bins[0]-750)<11 && Math.abs(bins[1]-1500)<11
    },[left,right])
    console.log(await page.locator('.readings').textContent())
  }
  await levels(-9.03,-15.05)
  await navigate(page,'Audio Lab')
  await button('Bass').click()
  await button('EQ ON').click()
  await navigate(page,'Live Analyzer')
  await page.locator('canvas').scrollIntoViewIfNeeded()
  await levels(-9.03,-15.05)
  await field('Signal tap').selectOption('post')
  await levels(-15.05,-21.05)
  await field('FFT size').selectOption('8192')
  await field('Smoothing 0.65').press('ArrowLeft')
  await levels(-15.05,-21.05)
  for(const mode of ['Stereo','Waveform']){
    await field('Visualization').selectOption(mode)
    await page.waitForTimeout(250)
    assert.ok(await page.locator('canvas').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n>0)))
  }
  await navigate(page,'Library')
  await page.waitForTimeout(180)
  const stopped=await page.evaluate(()=>window.framesDrawn)
  await page.waitForTimeout(230)
  assert.equal(await page.evaluate(()=>window.framesDrawn),stopped)
  assert.deepEqual(await audio.evaluate(el=>[el===window.song,!el.paused,window.contexts.length,window.interruptions]),[true,true,1,[]])
  await navigate(page,'Now Playing')
  await page.getByRole('button',{name:'Signal path',exact:true}).click()
  const path=await page.locator('.signal').textContent()
  console.log(path)
  for(const value of ['Source audio','Browser processing','48 kHz','16 bit','1,536 kbps','44.1 kHz','Graphic · bypass','-6.00 dB','system audio']) assert.ok(path.includes(value),value)
  await button('Pause').click()
  await page.getByRole('button',{name:'Lyrics',exact:true}).click()
  await upload('Import lyrics','a.lrc','[00:00.00]First\n[00:01.00]Second\n[00:02.00][00:07.50]Third')
  const line=title=>page.locator('.lyrics button[aria-current=true]').getByText(title,{exact:true}).waitFor()
  await audio.evaluate(el=>el.currentTime=0.8)
  await line('First')
  await button('Play').click()
  await line('Second')
  await button('Pause').click()
  await page.waitForTimeout(260)
  await line('Second')
  await field('Lyrics offset').fill('500')
  await audio.evaluate(el=>el.currentTime=1.7)
  await line('Third')
  await button('Second').click()
  assert.ok(Math.abs(await audio.evaluate(el=>el.currentTime)-0.5)<0.01)
  await navigate(page,'Library')
  await page.getByRole('button',{name:/^Legacy\b/}).click()
  await navigate(page,'Now Playing')
  await page.getByRole('button',{name:'Lyrics',exact:true}).click()
  await page.getByText('No lyrics for this track').waitFor()
  await navigate(page,'Library')
  await button('Stereo.wav').click()
  await navigate(page,'Now Playing')
  await page.getByRole('button',{name:'Lyrics',exact:true}).click()
  await line('First')
  await navigate(page,'Audio Lab')
  await button('Parametric EQ').click()
  await page.locator('.saved summary').click()
  await field('Preset name').fill('Reference')
  await button('Save preset').click()
  await button('Graphic EQ').click()
  await navigate(page,'IEM Profiles')
  await button('Add IEM').click()
  await field('IEM name').fill('Model A')
  await field('Brand').fill('Example')
  await field('Driver configuration').fill('1 DD')
  await field('Impedance (Ω)').fill('16')
  await field('Sensitivity (include unit)').fill('100 dB/mW')
  await field('Notes').fill('Test')
  await field('Linked PEQ').selectOption('Reference')
  await upload('IEM photo','image.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'),'image/png')
  await page.locator('.iem-photo').waitFor()
  await upload('Import measurement','bad.csv','0,1\n100,3')
  await page.getByText(/Invalid frequency/).waitFor()
  await upload('Import measurement','a.csv','Frequency (Hz),SPL\n1000,90\n20,94\n1000,92\n20000,80')
  await page.locator('.measurements svg').waitFor()
  await button('Save IEM').click()
  await page.getByText('Profile saved').waitFor()
  await button('Edit Model A').click()
  await button('Duplicate IEM').click()
  await field('IEM name').fill('Model B')
  await upload('Import measurement','b.txt','20 90\n1000 88\n20000 85')
  await button('Save IEM').click()
  await button('Model A').click()
  await button('Align at 1 kHz').click()
  assert.equal(await page.locator('.measurements polyline').count(),2)
  await button('Apply linked PEQ for Model A').click()
  await navigate(page,'Audio Lab')
  assert.equal(await button('Parametric EQ').getAttribute('aria-pressed'),'true')
  await navigate(page,'IEM Profiles')
  await button('Edit Model A').click()
  const download=page.waitForEvent('download')
  await button('Export IEM JSON').click()
  const json=await readFile(await (await download).path(),'utf8')
  assert.deepEqual(JSON.parse(json).curve,[[20,94],[1000,91],[20000,80]])
  page.on('dialog',d=>d.accept())
  await button('Delete IEM').click()
  await upload('Import Profile','profile.json',json)
  await page.getByText('Profile saved').waitFor()
  await page.reload()
  await navigate(page,'Library')
  await button('Stereo.wav').click()
  await navigate(page,'Now Playing')
  await page.getByRole('button',{name:'Lyrics',exact:true}).click()
  await page.locator('.lyrics button').first().waitFor()
  assert.equal(await field('Lyrics offset').inputValue(),'500')
  await button('Pause').click()
  await upload('Import lyrics','long.lrc',Array.from({length:25},(_,i)=>'[00:'+String(i).padStart(2,'0')+'.00]Verse '+i).join('\n'))
  await button('Verse 12').waitFor()
  await field('Lyrics offset').fill('-500')
  await audio.evaluate(el=>el.currentTime=12.8)
  await line('Verse 12')
  assert.ok(await page.locator('.lyrics').evaluate(el=>el.scrollTop>0))
  await button('Verse 10').click()
  assert.ok(Math.abs(await audio.evaluate(el=>el.currentTime)-10.5)<0.01)
  await upload('Import lyrics','plain.txt','Plain text\nAnother line')
  await page.getByText('Plain text').waitFor()
  await navigate(page,'Audio Lab')
  await navigate(page,'IEM Profiles')
  await button('Edit Model A').click()
  assert.equal(await field('Notes').inputValue(),'Test')
  assert.equal(await field('Linked PEQ').inputValue(),'Reference')
  await page.waitForFunction(()=>document.querySelector('.iem-photo')?.naturalWidth===1)
  await page.keyboard.press('Escape')
  await navigate(page,'Live Analyzer')
  await navigate(page,'Now Playing')
  for(const [w,h] of [[320,568],[360,800],[375,667],[390,844],[414,896],[430,932],[768,1024],[900,1440]]){
    for(const [width,height] of [[w,h],[h,w]]){
      await page.setViewportSize({width,height})
      for(const name of ['Audio Lab','Now Playing','IEM Profiles','Live Analyzer','Library','Overview']){
        await navigate(page,name)
        assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('.scroll-area'),...document.querySelectorAll('.feature')]
          .every(el=>el.scrollWidth<=el.clientWidth+1)),name+' overflow '+width+'x'+height)
      }
    }
  }
  assert.deepEqual(errors,[])
  console.log('Phase 5 offline migration, analyzer, signal path, lyrics, IEM CRUD, JSON and responsive panels passed')
  await page.close()
}
