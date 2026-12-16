import {chromium,firefox} from 'playwright-core'
import {serve,button,preferTracks,upload} from './release.fixture.mjs'

// A tiny self-contained FLAC fixture. 100 fixed-size frames, one verbatim 16-bit channel.
function crc(buffer,bits,poly){
  let value=0
  for(const byte of buffer){
    value^=byte<<(bits-8)
    for(let i=0;i<8;i++)value=((value<<1)^(value&(1<<(bits-1))?poly:0))&((1<<bits)-1)
  }
  return value
}
function flac(){
  const info=Buffer.alloc(42)
  info.write('fLaC')
  info.writeUInt32BE(0x80000022,4)
  info.writeUInt16BE(4096,8)
  info.writeUInt16BE(4096,10)
  info.writeUIntBE(8201,12,3)
  info.writeUIntBE(8201,15,3)
  info.writeBigUInt64BE((44100n<<44n)|(15n<<36n)|409600n,18)
  const frames=Array.from({length:100},(_,i)=>{
    const frame=Buffer.alloc(8201)
    frame.set([255,248,201,8,i])
    frame[5]=crc(frame.subarray(0,5),8,7)
    frame[6]=2
    for(let j=0;j<4096;j++)frame.writeInt16BE(Math.round(5000*Math.sin((4096*i+j)*0.1)),7+2*j)
    frame.writeUInt16BE(crc(frame.subarray(0,-2),16,0x8005),frame.length-2)
    return frame
  })
  return {name:'tone.flac',mimeType:'audio/flac',buffer:Buffer.concat([info,...frames])}
}

const server=await serve()
try{
  for(const channel of (process.env.BROWSERS||'msedge').split(',')){
    const browser=channel==='firefox'?await firefox.launch():await chromium.launch({channel})
    try{
      const p=await browser.newPage()
      p.setDefaultTimeout(8000)
      await preferTracks(p)
      await p.goto(server.url)
      await p.waitForFunction(()=>navigator.serviceWorker.controller)
      if(channel!=='firefox')await p.context().setOffline(true)
      await upload(p).setInputFiles(flac())
      await p.locator('.track').filter({hasText:'tone.flac'}).click()
      await p.waitForFunction(()=>document.querySelector('audio').currentTime>0.25).catch(async error=>{
        console.log(channel,await p.locator('audio').evaluate(a=>[a.error?.code,a.error?.message,a.duration,a.readyState,a.paused,a.currentTime]))
        console.log(await p.locator('.error').allTextContents())
        throw error
      })
      await button(p,'Now Playing').click()
      await p.getByRole('button',{name:'Signal path',exact:true}).click()
      await p.locator('.signal').getByText('FLAC',{exact:true}).waitFor()
      await p.locator('.signal').getByText('44.1 kHz',{exact:true}).waitFor()
      await p.waitForFunction(()=>/Peak -[0-9]/.test(document.querySelector('.signal .peak').textContent))
      console.log(channel,'FLAC metadata, playback and post-DSP signal passed')
    }finally{await browser.close()}
  }
}finally{server.close()}
