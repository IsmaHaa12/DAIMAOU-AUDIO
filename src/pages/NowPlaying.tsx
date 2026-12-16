import {Maximize,Minimize,MicVocal,Route,Import,X,ListMusic} from 'lucide-react'
import {useEffect,useState,useRef,type ReactNode,type RefObject} from 'react'
import type {AudioEngine} from '../audio/AudioEngine'
import type {Track} from '../library'
import type {Database} from '../storage/experience'
import {Cover} from '../components/Player'
import {Lyrics} from '../components/Lyrics'
import {SignalPath} from '../components/SignalPath'
import {Analyzer} from '../components/Analyzer'

type Props={jump?:{id:string},track?:Track,engine:AudioEngine|null,db:Database,audio:RefObject<HTMLAudioElement|null>,
  playing:boolean,player:ReactNode,immersive:boolean,toggle:()=>void,upload:()=>void,queue:Track[],select:(track:Track,order?:Track[])=>void,close:()=>void}

export function NowPlaying({jump,track,engine,db,audio,playing,player,immersive,toggle,upload,queue,select,close}:Props){
  const [hasLyrics,setHasLyrics]=useState(!!track?.embedded?.lines.length)
  const showLyrics=!!track && hasLyrics
  const spectrum=<Analyzer preview engine={engine} playing={playing}/>
  const frame=useRef<HTMLElement>(null)
  const [view,setView]=useState<'queue'|'lyrics'|'signal'>('queue')
  const index=queue.findIndex(t=>t.id===track?.id)
  const upcoming=index<0?queue:queue.slice(index+1)
  useEffect(()=>{
    if(!jump)return
    setView(jump.id==='signal'?'signal':'lyrics')
    const section=document.getElementById(jump.id)
    const id=requestAnimationFrame(()=>{section?.focus({preventScroll:true});section?.scrollIntoView({block:'nearest'})})
    return ()=>cancelAnimationFrame(id)
  },[jump])
  const cover=track?.cover
  useEffect(()=>{
    const panel=frame.current!
    panel.style.removeProperty('--ambient')
    if(!cover || !window.createImageBitmap)return
    let disposed=false
    // Downsample locally. Use a translucent tint to keep text contrast predictable.
    void createImageBitmap(cover).then(bitmap=>{
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=1
      const pen=canvas.getContext('2d')!
      pen.drawImage(bitmap,0,0,1,1)
      bitmap.close()
      const [r,g,b]=pen.getImageData(0,0,1,1).data
      if(!disposed) panel.style.setProperty('--ambient','rgb('+r+' '+g+' '+b+' / 48%)')
    }).catch(()=>{})
    return ()=>{disposed=true}
  },[cover])
  return <section className={showLyrics?'now panel':'now panel instrumental'} ref={frame}>
    <div className="listen-top"><button onClick={close} aria-label="Close Now Playing"><X/></button><small>Now Playing</small><button aria-label={immersive?'Exit fullscreen':'Fullscreen'} onClick={toggle}>{immersive?<Minimize/>:<Maximize/>}</button></div>
    <div className="record">
      <Cover blob={cover}/>
      <h3>{track?.title||'No track selected'}</h3>
      <p>{track?[track.artist,track.album].filter(Boolean).join(' · '):'Import a local track to start listening.'}</p>
      {!track && <button onClick={upload}><Import/>Choose local files</button>}
      {player}

    </div>
    <div className="companion">
      <div className="listen-tabs" role="group" aria-label="Listening panels">
        <button aria-pressed={view==='queue'} onClick={()=>setView('queue')}><ListMusic/>Up Next</button>
        <button aria-pressed={view==='lyrics'} onClick={()=>setView('lyrics')}><MicVocal/>Lyrics</button>
        <button aria-pressed={view==='signal'} onClick={()=>setView('signal')}><Route/>Signal path</button>
      </div>
      <section className="listen-queue" hidden={view!=='queue'}>
        <h2>Up Next</h2><p>{track?'Playing from '+(track.album||'your library'):'Your playback queue'}</p>
        {upcoming.length?<div className="listen-queue-list">{upcoming.map(t=><button key={t.id} className="home-track" onClick={()=>select(t,queue)} aria-label={'Play '+t.title+' '+(t.artist||'Unknown Artist')}><Cover thumbnail blob={t.cover}/><span><strong>{t.title}</strong><small>{t.artist||'Unknown Artist'}</small></span></button>)}</div>:<div className="listen-empty"><ListMusic/><strong>Nothing in Up Next</strong><p>Songs you play next appear here.</p></div>}
      </section>
      <div className="feature" id="lyrics" tabIndex={-1} hidden={view!=='lyrics'}>
        <header><h2><MicVocal/>Lyrics</h2>

        </header>
        {track?<Lyrics onPresence={setHasLyrics} key={track.id} track={track} db={db} audio={audio}/>:<p>Choose a track to view embedded lyrics or import LRC and TXT.</p>}
      </div>
      {view==='signal' && <div className="instrumental-scope">{spectrum}</div>}
      <div className="feature" id="signal" tabIndex={-1} hidden={view!=='signal'}>
        <h2><Route/>Signal path</h2>
        {track?<SignalPath track={track} engine={engine}/>:<p>Source details appear when a track is selected.</p>}
      </div>
    </div>
  </section>
}

