import {useMemo,useRef,useState,useEffect} from 'react'
import type {Playlist,Track} from '../library'
import type {Profile} from '../audio/parametric'
import {AudioEngine} from '../audio/AudioEngine'
import {useMediaSession} from '../audio/useMediaSession'

export function usePlayback(tracks:Track[],lists:Playlist[]){
  const audio = useRef<HTMLAudioElement>(null)
  const engine = useRef<AudioEngine | null>(null)
  // Invalidate pending resume requests when the source changes or playback is paused.
  const request = useRef(0)
  const [gains,setGains] = useState<number[]>(Array(10).fill(0))
  const [enabled,setEnabled] = useState(true)
  const [preamp,setPreamp] = useState(0)
  const [parametric,setParametric]=useState(false)
  const [peq,setPeq]=useState<Profile>({bands:[],preamp:0})
  const profile=parametric?peq:null
  const [error,setError] = useState('')
  const [active,setActive] = useState('')
  const [listId,setListId] = useState('')

  const [sequence,setSequence]=useState<string[]>()
  const list = lists.find(l => l.id === listId)
  const byId = useMemo(()=>new Map(tracks.map(t => [t.id,t])),[tracks])
  const collection = useMemo(()=>list ? list.ids.flatMap(id => byId.get(id) ?? []) : tracks,[list,byId,tracks])
  // The active album is an ordered snapshot of IDs. Browsing never mutates it.
  const queue=useMemo(()=>{
    const remaining=sequence?.flatMap(id=>byId.get(id)??[])
    return remaining?.length?remaining:collection
  },[sequence,byId,collection])
  const current = byId.get(active) ?? queue[0]

  const index = queue.findIndex(t => t === current)
  useEffect(() => {
    if (active && !tracks.some(t => t.id === active)) setActive('')
  }, [tracks, active])
  useEffect(() => { engine.current?.update({gains,enabled,preamp,profile}) },[gains,enabled,preamp,profile])
  useEffect(() => () => { void engine.current?.close() },[])
  useEffect(() => {
    const el = audio.current!
    if (!current) return
    const url = URL.createObjectURL(current.file)
    el.src = url
    return () => {
      request.current++
      el.pause()
      el.removeAttribute('src')
      el.load()
      URL.revokeObjectURL(url)
    }
  }, [current])

  function pause() {
    request.current++
    audio.current?.pause()
  }
  async function play(track?: Track) {
    const el = audio.current
    if (!track || !el) return
    const token = ++request.current
    try {
      setError('')
      if(typeof AudioContext==='undefined'){
        setError('Web Audio unavailable. Playing without DSP.')
        await el.play()
        return
      }
      if (!engine.current) {
        engine.current = new AudioEngine(el)
        engine.current.update({gains,enabled,preamp,profile})
      }
      await engine.current.context.resume()
      if (token===request.current && el.paused) await el.play()
    } catch (e) {
      if (token===request.current && !(e instanceof DOMException && e.name === 'AbortError')){
        const codec=track.source?.codec
        setError(e instanceof DOMException && e.name==='NotSupportedError'
          ? 'Unsupported audio source'+(codec?' ('+codec+')':'')+'. '+(/alac|apple lossless/i.test(codec??'')?'Try a lossless FLAC copy; this browser may not decode ALAC.':'Check format and browser support.')
          :String(e))
      }
    }
  }

  function select(track: Track) {
    if (track === current) { setActive(track.id); void play(track) }
    else { pending.current = track.id; setActive(track.id) }
  }
  const pending = useRef('')
  useEffect(() => {
    if (current && pending.current === current.id) {
      pending.current = ''
      void play(current)
    }
  }, [current])

  const [playing,setPlaying] = useState(false)
  const controls = {
    play:()=>{if (current) select(current)},
    pause,
    previous:index>0?()=>select(queue[index-1]):undefined,
    next:queue[index+1]?()=>select(queue[index+1]):undefined
  }
  useMediaSession(audio,current,playing,controls)
  const dsp={gains,enabled,preamp,profile}
  return {audio,engine:engine.current,playing,controls,error,setError,setPlaying,current,
    select:(track:Track,order?:Track[])=>{
      setSequence(order?.map(t=>t.id))
      select(track)
    },
    listId,setListId,chooseCollection:(id:string)=>{setSequence(undefined);setListId(id)},
    queue:collection,playbackQueue:queue,dsp,editor:{...dsp,setGains,setEnabled,setPreamp,setPeq,setParametric}}
}
