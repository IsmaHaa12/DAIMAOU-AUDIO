import {textFile} from '../utils/imports'
import {useEffect,useRef,useState,type RefObject} from 'react'
import {activeLine,parseLyrics} from '../utils/lyrics'
import {getLyrics,put,remove,type Database} from '../storage/experience'
import type {Track} from '../library'
import type {TrackLyrics} from '../types'
import {LocalFile} from './Section'
import {useVisible} from '../hooks/useVisible'

export function Lyrics({db,track,audio,onPresence}:{onPresence:(present:boolean)=>void,db:Database,track:Track,audio:RefObject<HTMLAudioElement|null>}){
  const [saved,setSaved]=useState<TrackLyrics>()
  const [message,setMessage]=useState('')
  const [ready,setReady]=useState(!db)
  const [offsetDraft,setOffsetDraft]=useState<string|null>(null)
  const [active,setActive]=useState(-1)
  const [follow,setFollow]=useState(true)
  const box=useRef<HTMLDivElement>(null)
  const visible=useVisible(box)
  const data=saved??track.embedded
  const hasLines=!!data?.lines.length
  useEffect(()=>onPresence(hasLines),[hasLines,onPresence])
  const synced=data?.lines[0]?.time!==undefined
  useEffect(()=>{
    let alive=true
    if(db) getLyrics(db,track.id).then(record=>{if(alive)setSaved(record)})
      .catch(e=>setMessage(String(e))).finally(()=>setReady(true))
    return ()=>{alive=false}
  },[track.id,db])
  useEffect(()=>{
    const el=audio.current
    if(!el || !data || !synced || !visible) return
    const sync=()=>setActive(activeLine(data.lines,el.currentTime*1000+data.offset))
    const events=['seeking','seeked','pause','playing','timeupdate']
    events.forEach(event=>el.addEventListener(event,sync))
    const timer=setInterval(()=>{if(!el.paused) sync()},50)
    sync()
    return ()=>{
      clearInterval(timer)
      events.forEach(event=>el.removeEventListener(event,sync))
    }
  },[audio,data,synced,visible])
  useEffect(()=>{
    const el=box.current
    const line=el?.children[active] as HTMLElement|undefined
    if(follow && el && line) el.scrollTop=line.offsetTop-(el.clientHeight-line.clientHeight)/2
    else if(el && active<0) el.scrollTop=0
  },[active,follow,data])
  async function update(record?:TrackLyrics) {
    setSaved(record)
    setMessage('')
    if(!db){setMessage('Session only');return}
    try {
      if(record) await put(db,'lyrics',record)
      else await remove(db,'lyrics',track.id)
    } catch {setMessage('Lyrics could not be saved. Check site storage.')}
  }
  async function importText(file:File){
    try{
      if(file.size>1024*1024) throw Error('Lyrics exceed 1 MiB')
      const parsed=parseLyrics(await textFile(file,/\.(lrc|txt)$/i))
      if(!parsed.lines.length) throw Error('No lyrics found')
      await update({...parsed,id:track.id,origin:file.name})
    }catch(e){setMessage(String(e))}
  }
  return <>
    {ready && <div className="options">
      <LocalFile label="Import lyrics" accept=".lrc,.txt" read={importText}/>
      {saved && <button onClick={()=>void update()}>Restore embedded</button>}
    </div>}
    {message && <p role="alert">{message}</p>}
    <p>{saved?.origin??(data?'Embedded lyrics':'No lyrics for this track')}</p>
    {synced && data && <div className="options">
      <label>Offset (ms)<input type="number" aria-label="Lyrics offset" value={offsetDraft??data.offset} onBlur={()=>setOffsetDraft(null)}
        onChange={e=>{
          setOffsetDraft(e.target.value)
          if(!e.target.value) return
          const offset=Number(e.target.value)
          if(Number.isSafeInteger(offset)) void update({...data,id:track.id,offset,origin:saved?.origin??'Embedded lyrics'})
        }}/></label>
      <button aria-pressed={follow} onClick={()=>setFollow(!follow)}>Auto-scroll</button>
    </div>}
    <div className="lyrics" ref={box}>
      {data?.lines.map(({text,time},i)=>time===undefined?<p key={i}>{text}</p>:
        <button key={i} aria-current={active===i?'true':undefined} onClick={()=>{
          const el=audio.current!
          if(Number.isFinite(el.duration)) el.currentTime=Math.max(0,Math.min(el.duration,(time-data.offset)/1000))
        }}>{text||'♪'}</button>)}
    </div>
  </>
}


