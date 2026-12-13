import {useEffect,useState} from 'react'
import {readTrack,type Track} from '../library'

// Re-read only the selected legacy file. Never replace the playing Track object.
export function useSource(track?:Track){
  const [legacy,setLegacy]=useState<Track>()
  useEffect(()=>{
    let active=true
    if(track && !track.source) void readTrack(track.file).then(value=>{if(active)setLegacy(value)})
    return ()=>{active=false}
  },[track])
  return track && !track.source && legacy?.id===track.id?legacy:track
}

