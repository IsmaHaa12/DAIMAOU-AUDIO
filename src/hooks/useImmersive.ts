import {useEffect,useState} from 'react'

export function useImmersive(){
  const [immersive,set]=useState(false)
  useEffect(()=>{
    const sync=()=>set(!!document.fullscreenElement)
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!document.fullscreenElement)set(false)}
    document.addEventListener('fullscreenchange',sync)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('fullscreenchange',sync)
      document.removeEventListener('keydown',escape)
    }
  },[])
  async function toggle(){
    if(immersive){
      if(document.fullscreenElement) await document.exitFullscreen().catch(()=>{})
      set(false)
    }else{
      set(true)
      // Keep the in-app focus layout when native fullscreen is unavailable.
      if(document.fullscreenEnabled)await document.documentElement.requestFullscreen().catch(()=>{})
    }
  }
  return {immersive,toggle}
}
