import {useEffect,useState,type RefObject} from 'react'

export function useVisible(ref:RefObject<Element|null>){
  const [visible,setVisible]=useState(false)
  useEffect(()=>{
    let intersecting=false
    const update=()=>setVisible(intersecting && !document.hidden)
    const observer=new IntersectionObserver(([entry])=>{
      intersecting=entry.isIntersecting
      update()
    })
    if(ref.current) observer.observe(ref.current)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      observer.disconnect()
      document.removeEventListener('visibilitychange',update)
    }
  },[ref])
  return visible
}
