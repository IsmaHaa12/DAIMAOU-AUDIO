import {Artwork} from './Artwork'
import { useEffect, useState, type RefObject } from 'react'
import { MicVocal, Route, AudioLines, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import type { Track } from '../library'

export function Cover({blob,thumbnail=false}:{blob?:Blob,thumbnail?:boolean}) {
  const style = thumbnail ? 'thumbnail' : 'art'
  const [url,setUrl] = useState('')
  useEffect(()=>{
    const next = blob ? URL.createObjectURL(blob) : ''
    setUrl(next)
    return ()=>URL.revokeObjectURL(next)
  },[blob])
  return url ? <img className={style} src={url} alt={thumbnail?'': 'Album art'} loading={thumbnail?'lazy':'eager'} onError={()=>setUrl('')}/> :
    !thumbnail?<Artwork/>:<div className={style+' placeholder'} aria-hidden="true"><div className="disc"><AudioLines/></div></div>
}

export const time = (seconds:number) => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
type Props = {
  shortcut:(id:'lyrics'|'signal')=>void, inline:boolean, audio:RefObject<HTMLAudioElement|null>, current?:Track, playing:boolean, open:()=>void,
  toggle:()=>void, previous?:()=>void, next?:()=>void
}
export function Player({shortcut,inline,audio,current,playing,open,toggle,previous,next}:Props) {
  const [position,setPosition] = useState(0)
  const [duration,setDuration] = useState(0)
  const [volume,setVolume] = useState(1)
  const [muted,setMuted] = useState(false)
  useEffect(()=>{
    const el = audio.current!
    function sync(){
      setPosition(el.currentTime || 0)
      setDuration(Number.isFinite(el.duration)?el.duration:0)
      setVolume(el.volume)
      setMuted(el.muted)
    }
    const events = ['timeupdate','durationchange','emptied','volumechange']
    events.forEach(event=>el.addEventListener(event,sync))
    sync()
    return ()=>events.forEach(event=>el.removeEventListener(event,sync))
  },[audio,current])
  return <footer className={inline?'integrated':'player-bar'}>
    {!inline && <button className="summary" onClick={open} title="Open Now Playing" aria-label={'Open Now Playing '+(current?.title||'No track selected')+' '+(current?.artist||'')}>
      <Cover thumbnail blob={current?.cover}/><span>{current?.title || 'No track selected'}<small>{current?.artist}</small></span>
    </button>}
    <div className="transport">
      <button title="Previous" aria-label="Previous" disabled={!previous} onClick={previous}><SkipBack/></button>
      <button className="primary" title={playing?'Pause':'Play'} aria-label={playing?'Pause':'Play'} disabled={!current} onClick={toggle}>{playing?<Pause/>:<Play/>}</button>
      <button title="Next" aria-label="Next" disabled={!next} onClick={next}><SkipForward/></button>
    </div>
    <div className="seek">{time(position)}
      <input type="range" aria-label="Seek" aria-valuetext={time(position)} min="0" max={duration} step="0.1" disabled={!duration}
        value={position} onInput={e=>{
          const target = e.currentTarget.valueAsNumber
          setPosition(target)
          audio.current!.currentTime=target
        }}/>{time(duration)}
    </div>
    <div className="volume">
      {!inline && <>
        <button title="Lyrics" aria-label="Show lyrics" onClick={()=>shortcut('lyrics')}><MicVocal/></button>
        <button title="Signal path" aria-label="Show signal path" onClick={()=>shortcut('signal')}><Route/></button>
      </>}
      <button title={muted?'Unmute':'Mute'} aria-label={muted?'Unmute':'Mute'} onClick={()=>audio.current!.muted=!muted}>{muted||!volume?<VolumeX/>:<Volume2/>}</button>
      <input aria-label="Volume" type="range" min="0" max="1" step=".01" value={volume} onChange={e=>{
        setVolume(e.target.valueAsNumber)
        audio.current!.volume=Number(e.target.value)
        audio.current!.muted=false
      }}/>
    </div>
  </footer>
}




