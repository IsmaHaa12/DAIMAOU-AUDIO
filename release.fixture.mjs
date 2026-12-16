const navName=name=>({'Library':'Music Library','Audio Lab':'Audio Laboratory / EQ','Now Playing':'Now Playing / Player','Live Analyzer':'Live Analyzer / Scope','Overview':'Overview / Home'})[name]??name
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

export async function serve(root='dist'){
  const base='/DAIMAOU-AUDIO/'
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'}
  const server=createServer(async(req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname
    if(path==='/control'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<title>Upgrade monitor</title>');return}
    const file=path.slice(base.length)||'index.html'
    try{
      if(!path.startsWith(base)||! /^(assets\/)?[\w.-]+$/.test(file)||!mime[extname(file)])throw Error()
      const data=await readFile(root+'/'+file)
      res.writeHead(200,{'Content-Type':mime[extname(file)],'Cache-Control':'no-store'})
      res.end(data)
    }catch{res.writeHead(404);res.end()}
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  return {url:'http://127.0.0.1:'+server.address().port+base,upgrade:()=>{root='dist'},close:()=>server.close()}
}

export function wav(name='sample.wav'){
  const b=Buffer.alloc(160044)
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22)
  b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32)
  b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40)
  for(let i=44;i<b.length;i+=2)b.writeInt16LE(4000*Math.sin(i*.17),i)
  return {name,mimeType:'audio/wav',buffer:b}
}
export const button=(p,name)=>name.endsWith('.wav') && !name.startsWith('Actions for ')
  ?p.locator('.track').filter({has:p.getByText(name,{exact:true})})
  :p.getByRole('button',{name:navName(name),exact:true})
export const upload=p=>p.locator('input[type=file][multiple]:not([webkitdirectory]):enabled')

// Earlier regression scenarios exercise the Tracks category explicitly.
export const preferTracks=target=>target.addInitScript(()=>{
  if(window===window.top && location.protocol==='http:')localStorage.setItem('daimaou.library.category','Tracks')
})

 // Navigate through the public UI; listening mode deliberately hides the sidebar.
export async function navigate(p,name){
  const close=p.getByRole('button',{name:'Close Now Playing',exact:true})
  // Wait for the route, not the lazy-loaded close button, before leaving listening mode.
  if(await p.locator('main.view-now').count()){
    if(name==='Now Playing'){await close.waitFor();return}
    await close.click()
    await p.locator('main.view-overview').waitFor()
    if(name==='Overview')return
  }
  await button(p,name).click()
  if(name==='Now Playing')await close.waitFor()
}
