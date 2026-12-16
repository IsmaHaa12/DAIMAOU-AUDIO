import {preferTracks} from './release.fixture.mjs'
import {navigate,button as findButton} from './release.fixture.mjs'
import assert from 'node:assert/strict'

export async function obsidian(browser,url,stage){
 const page=await browser.newPage({viewport:{width:1366,height:900}})
 await preferTracks(page)
 page.setDefaultTimeout(5000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 const button=name=>findButton(page,name)
 await button('Collapse sidebar').focus()
 await page.keyboard.press('Enter')
 assert.equal(await button('Expand sidebar').getAttribute('aria-expanded'),'false')
 await button('Expand sidebar').click()
 await page.emulateMedia({reducedMotion:'reduce'})
 await button('Library').focus()
 await page.keyboard.press('Enter')
 assert.ok(await page.locator('h1').evaluate(el=>document.activeElement===el))
 assert.equal(await page.locator('.library').evaluate(el=>getComputedStyle(el).animationName),'none')
 await page.emulateMedia({reducedMotion:'no-preference'})
 for(const name of ['Overview','Now Playing','Library','Audio Lab','Live Analyzer','IEM Profiles']){
   await navigate(page,name)
   if(name==='Now Playing') await page.getByRole('button',{name:'Close Now Playing'}).waitFor()
   else assert.equal(await button(name).getAttribute('aria-current'),'page')
   assert.equal(await page.locator('audio').count(),1)
   assert.ok(await page.evaluate(()=>document.querySelector('.scroll-area').scrollWidth<=document.querySelector('.scroll-area').clientWidth),name)
 }
 await navigate(page,'Overview')
 assert.equal(await page.getByRole('slider',{name:'Preamp'}).count(),0)
 if(stage==='shell'||stage==='gallery') await page.screenshot({path:'screenshots/empty.png',animations:'disabled'})
 await button('Show lyrics').click()
 await page.locator('#lyrics').waitFor()
 await button('Fullscreen').click()
 await page.locator('main.immersive').waitFor()
 await button('Exit fullscreen').click()
 await page.getByRole('button',{name:'Signal path',exact:true}).click()
 await page.locator('#signal').waitFor()
 await navigate(page,'Overview')
 await button('Open Audio Laboratory').click()
 assert.equal(await page.locator('.bands input:visible').count(),10)
 await button('Parametric EQ').click()
 await button('Add filter').click()
 assert.ok(await page.getByLabel('Gain 1',{exact:true}).isVisible())
 await navigate(page,'Library')
 await button('Grid view').click()
 await button('List view').click()
 for(const [width,height] of [[320,568],[390,844],[568,320],[932,430],[768,1024]]){
   await page.setViewportSize({width,height})
   for(const name of ['Overview','Now Playing','Library','Audio Lab','Live Analyzer','IEM Profiles']){
     await navigate(page,name)
     const issues=await page.evaluate(()=>{
       const area=document.querySelector('.scroll-area')
       const nav=document.querySelector('nav')
       const bar=document.querySelector('.player-bar')
       const inline=document.querySelector('.integrated')
       const errors=[]
       if(area.scrollWidth>area.clientWidth+1||document.documentElement.scrollWidth>innerWidth) errors.push('overflow')
       if(innerWidth<=740||innerHeight<=480){
         if(nav.getBoundingClientRect().bottom>innerHeight+1)errors.push('nav')
         if(bar && (bar.getBoundingClientRect().bottom>nav.getBoundingClientRect().top+1||area.getBoundingClientRect().bottom>bar.getBoundingClientRect().top+1))errors.push('bar')
         if(document.querySelector('main.view-now') && (!inline || bar)) errors.push('duplicate player')
       }
       return errors
     })
     assert.deepEqual(issues,[],name+' '+width+' '+issues.join(','))

   }
 }
 await page.setViewportSize({width:1366,height:920})
 await navigate(page,'Library')
 // Local synthetic music fixture with decaying harmonics and stereo movement.
 await page.locator('input[multiple]:not([webkitdirectory])').evaluate(input=>{
   const transfer=new DataTransfer()
   for(const [i,name] of ['Moonrise','First Light','Dusk','Afterglow'].entries()){
     const rate=24000,frames=rate*(22+i)
     const bytes=new ArrayBuffer(44+4*frames)
     const v=new DataView(bytes)
     function text(at,s){new Uint8Array(bytes,at,s.length).set(new TextEncoder().encode(s))}
     text(0,'RIFF');text(8,'WAVEfmt ');text(36,'data')
     for(const [at,n] of [[4,bytes.byteLength-8],[16,16],[24,rate],[28,rate*4],[40,4*frames]])v.setUint32(at,n,true)
     for(const [at,n] of [[20,1],[22,2],[32,4],[34,16]])v.setUint16(at,n,true)
     for(let j=0;j<frames;j++){
       const t=j/rate
       let value=0
       for(const f of [55,110,164.81,220,329.63,440,554.37,659.25,880,1320,1760,2640]){
         value+=Math.sin(2*Math.PI*f*t*(1+i/4))*Math.exp(-((t+f/211)%1.5))*2300
       }
       v.setInt16(44+4*j,value,true)
       v.setInt16(46+4*j,value*Math.sin(t),true)
     }
     transfer.items.add(new File([bytes],name+'.wav',{type:'audio/wav'}))
   }
   input.files=transfer.files
   input.dispatchEvent(new Event('change',{bubbles:true}))
 })
 await button('Moonrise.wav').waitFor()
 await page.getByLabel('Sort tracks').selectOption('title')
 assert.equal(await page.locator('.track b').first().textContent(),'Afterglow.wav')
 await page.getByLabel('Format filter').selectOption('WAVE')
 await button('Grid view').click()
 assert.equal(await page.locator('.grid .track').count(),4)
 await button('Afterglow.wav').click({button:'right'})
 await page.getByRole('dialog').waitFor()
 await page.keyboard.press('Escape')
 await button('List view').click()
 await button('Moonrise.wav').click()
 await page.locator('audio').evaluate(el=>el.loop=true)
 await navigate(page,'Audio Lab')
 await button('Graphic EQ').click()
 await button('V-shape').click()
 await page.setViewportSize({width:1366,height:768})
 await page.locator('.scroll-area').evaluate(el=>el.scrollTop=0)
 await page.waitForTimeout(250)
 const bounds=await page.evaluate(()=>({
   bar:document.querySelector('.player-bar').getBoundingClientRect().top,
   bottom:Math.max(...Array.from(document.querySelectorAll('.lab .bands,.lab .saved summary,.lab .chart,.lab .pre,.lab .presets'),el=>el.getBoundingClientRect().bottom))
 }))
 console.log('Laptop layout',bounds)
 if(stage==='shell'||stage==='gallery')await page.screenshot({path:'screenshots/lab-laptop.png'})
 assert.ok(bounds.bottom<=bounds.bar)
 await navigate(page,'Now Playing')
 await page.getByRole('button',{name:'Signal path',exact:true}).click()
 await page.locator('.instrumental-scope canvas').waitFor()
 const alignment=await page.evaluate(()=>{const a=document.querySelector('.integrated .seek input').getBoundingClientRect(),b=document.querySelector('.integrated .volume input').getBoundingClientRect();return [Math.abs(a.left-b.left),Math.abs(a.width-b.width)]})
 assert.ok(alignment.every(n=>n<=1),'seek and volume alignment')
 await page.getByRole('button',{name:'Lyrics',exact:true}).click()
 await page.waitForTimeout(260)
 if(stage==='shell'||stage==='gallery')await page.screenshot({path:'screenshots/player-instrumental.png'})
 await page.setViewportSize({width:1366,height:920})
 await page.getByLabel('Import lyrics').setInputFiles({name:'Moonrise.lrc',mimeType:'text/plain',buffer:Buffer.from(
   '[00:00.00]Violet over water\n[00:01.00]The city folds away\n[00:03.00]A single light along the shore\n[00:06.00]The last train slips behind the hills\n[00:09.00]A quiet sky, a silver thread\n[00:13.00]We follow it home\n[00:17.00]Moonrise on the water')})
 await page.locator('.lyrics button').first().waitFor()
 await navigate(page,'IEM Profiles')
 for(const [width,height] of [[320,568],[568,320]]){
   await page.setViewportSize({width,height})
   await button('Add IEM').click()
   assert.ok(await page.locator('dialog[open]').evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().bottom<=innerHeight))
   await page.keyboard.press('Escape')
 }
 await page.setViewportSize({width:1366,height:920})
 await button('Add IEM').click()
 await page.getByLabel('IEM name').fill('Listening setup A')
 await button('Save IEM').click()
 await button('Set active').click()
 await button('Add IEM').click()
 await page.getByLabel('IEM name').fill('Listening setup B')
 await button('Save IEM').click()
 await navigate(page,'Overview')
 await page.getByText('Listening setup A',{exact:true}).first().waitFor()
 assert.equal(await page.locator('.summary-dsp dd').nth(1).textContent(),'V-shape')
 await button('Pause').click()
 await page.waitForFunction(()=>document.querySelector('.monitor .readings').textContent==='')
 await button('Play').click()
 if(stage==='shell'||stage==='gallery'){
   for(const [width,height,suffix] of [[1366,960,''],[390,844,'-mobile']]){
     await page.setViewportSize({width,height})
     for(const [name,id] of [['Overview','overview'],['Now Playing','player'],['Library','library'],['Audio Lab','lab'],['Live Analyzer','analyzer'],['IEM Profiles','iem']]){
       await navigate(page,name)
       await page.mouse.move(0,0)
       await page.waitForTimeout(420)
       await page.screenshot({path:'screenshots/'+id+suffix+'.png',animations:'disabled'})
     }
   }
 }
 assert.deepEqual(errors,[])
 console.log('Shell, sidebar and six workspaces passed')
 await page.close()
}





