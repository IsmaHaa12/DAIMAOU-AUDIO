import { useEffect, useRef, type RefObject } from 'react'
import type { Track } from '../library'

type Controls = {
  play:()=>void, pause:()=>void, previous?:()=>void, next?:()=>void
}

export function useMediaSession(audio:RefObject<HTMLAudioElement|null>, track:Track|undefined,
  playing:boolean, controls:Controls) {
  const latest = useRef(controls)
  latest.current = controls
  useEffect(()=>{
    const session = navigator.mediaSession
    if (!session || !track || typeof MediaMetadata==='undefined') return
    const url = track.cover && URL.createObjectURL(track.cover)
    session.metadata = new MediaMetadata({
      title:track.title, artist:track.artist, album:track.album,
      artwork:url ? [{src:url,type:track.cover?.type}] : []
    })
    return ()=>{
      session.metadata = null
      if (url) URL.revokeObjectURL(url)
    }
  },[track])

  useEffect(()=>{
    const session = navigator.mediaSession
    if (session) session.playbackState = playing ? 'playing' : track ? 'paused' : 'none'
  },[playing,track])

  useEffect(()=>{
    const session = navigator.mediaSession
    const el = audio.current
    if (!session || !el || !track) return
    function seek(time:number) {
      if (el && Number.isFinite(el.duration))
        el.currentTime = Math.min(el.duration,Math.max(0,time))
    }
    const handlers:Partial<Record<MediaSessionAction,MediaSessionActionHandler>> = {
      play:()=>latest.current.play(),
      pause:()=>latest.current.pause(),
      stop:()=>{latest.current.pause(); seek(0)},
      nexttrack:controls.next ? ()=>latest.current.next?.() : undefined,
      previoustrack:controls.previous ? ()=>latest.current.previous?.() : undefined,
      seekto:details=>seek(details.seekTime ?? el.currentTime),
      seekbackward:details=>seek(el.currentTime-(details.seekOffset ?? 10)),
      seekforward:details=>seek(el.currentTime+(details.seekOffset ?? 10))
    }
    const actions = Object.keys(handlers) as MediaSessionAction[]
    function register(clear:boolean) {
      for (const key of actions) {
        try { session.setActionHandler(key,clear ? null : handlers[key] ?? null) }
        catch { /* Browser support varies by action. */ }
      }
    }
    function update() {
      if (!el || !session.setPositionState) return
      if (!Number.isFinite(el.duration) || el.duration<=0 || !el.playbackRate) {
        session.setPositionState()
        return
      }
      session.setPositionState({duration:el.duration,position:Math.min(el.currentTime,el.duration),
        playbackRate:el.playbackRate})
    }
    const events = ['durationchange','seeked','ratechange','playing','pause']
    register(false)
    events.forEach(event=>el.addEventListener(event,update))
    update()
    return ()=>{
      register(true)
      events.forEach(event=>el.removeEventListener(event,update))
      session.setPositionState?.()
    }
  },[audio,track,!!controls.previous,!!controls.next])
}
