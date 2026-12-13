import {Maximize,Minimize,MicVocal,Route,Import} from 'lucide-react'
import {useEffect,useState,useRef,type ReactNode,type RefObject} from 'react'
import type {AudioEngine} from '../audio/AudioEngine'
import type {Track} from '../library'
import type {Database} from '../storage/experience'
import {Cover} from '../components/Player'
import {Lyrics} from '../components/Lyrics'
import {SignalPath} from '../components/SignalPath'
import {Analyzer} from '../components/Analyzer'

type Props={jump?:{id:string},track?:Track,engine:AudioEngine|null,db:Database,audio:RefObject<HTMLAudioElement|null>,
  playing:boolean,player:ReactNode,immersive:boolean,toggle:()=>void,upload:()=>void}

export function NowPlaying({jump,track,engine,db,audio,playing,player,immersive,toggle,upload}:Props){
  const [hasLyrics,setHasLyrics]=useState(!!track?.embedded?.lines.length)
  const showLyrics=!!track && hasLyrics
  const spectrum=<Analyzer preview engine={engine} playing={playing}/>
  const frame=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(!jump)return
    const section=document.getElementById(jump.id)
    section?.focus({preventScroll:true})
    section?.scrollIntoView({block:'nearest'})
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
      if(!disposed) panel.style.setProperty('--ambient','rgb('+r+' '+g+' '+b+' / 26%)')
    }).catch(()=>{})
    return ()=>{disposed=true}
  },[cover])
  return <section className={showLyrics?'now panel':'now panel instrumental'} ref={frame}>
    <div className="record">
      <Cover blob={cover}/>
      <h3>{track?.title||'No track selected'}</h3>
      <p>{track?[track.artist,track.album].filter(Boolean).join(' · '):'Import a local track to start listening.'}</p>
      {!track && <button onClick={upload}><Import/>Choose local files</button>}
      {player}
      {showLyrics && spectrum}
    </div>
    <div className="companion">
      <div className="feature" id="lyrics" tabIndex={-1}>
        <header><h2><MicVocal/>Lyrics</h2>
          <button aria-label={immersive?'Exit fullscreen':'Fullscreen'} title={immersive?'Exit fullscreen':'Fullscreen'}
            onClick={toggle}>{immersive?<Minimize/>:<Maximize/>}</button>
        </header>
        {track?<Lyrics onPresence={setHasLyrics} key={track.id} track={track} db={db} audio={audio}/>:<p>Choose a track to view embedded lyrics or import LRC and TXT.</p>}
      </div>
      {!showLyrics && <div className="instrumental-scope">{spectrum}</div>}
      <div className="feature" id="signal" tabIndex={-1}>
        <h2><Route/>Signal path</h2>
        {track?<SignalPath track={track} engine={engine}/>:<p>Source details appear when a track is selected.</p>}
      </div>
    </div>
  </section>
}

