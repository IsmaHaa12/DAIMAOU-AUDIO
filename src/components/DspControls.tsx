import {valid,type Profile} from '../audio/parametric'
import {useEffect,useState} from 'react'
import {frequencies, type AudioEngine, type Settings} from '../audio/AudioEngine'

export function Peak({engine}:{engine:AudioEngine|null}) {
  const [state,setState] = useState({label:'—',clip:false})
  useEffect(()=>{
    if (!engine) return
    let holdUntil = 0
    function refresh() {
      if (!engine) return
      const peak = engine.peak
      const now = performance.now()
      if (peak !== null && peak>=1) holdUntil = now+1500
      const label = engine.unavailable ? 'Unavailable' : peak===null ? '—' :
        (peak>0 ? (20*Math.log10(peak)).toFixed(1) : '−∞')+' dBFS'
      const clip = !engine.unavailable && now<holdUntil
      setState(old=>old.label===label && old.clip===clip ? old : {label,clip})
    }
    refresh()
    engine.peaks.addEventListener('change',refresh)
    return ()=>engine.peaks.removeEventListener('change',refresh)
  },[engine])
  return <small className="peak" data-clip={state.clip} title="Sample peak after EQ. Reduce preamp if CLIP appears.">
    {state.clip?'CLIP · ':''}Peak {state.label}
  </small>
}

export function SavedPresets<T extends Profile|Settings>({settings,apply}:{settings:T,apply:(p:T)=>void}) {
  type Preset = T & {name:string}
  const key = 'bands' in settings ? 'daimaou.peq.v1' : 'daimaou.dsp.presets.v1'
  function read():Preset[] {
    const parsed:unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    // Stored profiles may have been saved on a device with a different sample rate.
    // Validate Nyquist again against the current context before routing audio.
    if (!Array.isArray(parsed) || !parsed.every(p=>p && typeof p.name==='string' &&
      p.name.trim() && ('bands' in settings ? valid(p,Infinity) :
        Array.isArray(p.gains) && p.gains.length===frequencies.length &&
        p.gains.every((v:number)=>Number.isInteger(v) && Math.abs(v)<=12) &&
        Number.isFinite(p.preamp) && p.preamp>=-24 && p.preamp<=0)))
      throw Error('Invalid preset data')
    return parsed
  }
  const [items,setItems] = useState<Preset[]>([])
  const [name,setName] = useState('')
  const [error,setError] = useState('')
  useEffect(()=>{
    try { setItems(read()) }
    catch { setError('Local presets unavailable. Check site storage.') }
  },[])
  function save(remove=false, title=name.trim()) {

    if (!title) return
    try {
      const all = read()
      const rest = all.filter(p=>p.name!==title)
      if (rest.length!==all.length && !confirm((remove?'Delete':'Overwrite')+' preset “'+title+'”?')) return
      if (!remove) rest.push({...settings,name:title})
      localStorage.setItem(key,JSON.stringify(rest))
      if ('bands' in settings) window.dispatchEvent(new Event('peq-presets'))
      setItems(rest)
      if (!remove || name.trim()===title) setName(remove?'':title)
      setError('')
    } catch { setError('Could not save presets. Check site storage.') }
  }
  return <details className="saved">
    <summary>My presets ({items.length})</summary>
    <form onSubmit={e=>{e.preventDefault();save()}}>
      <input aria-label="Preset name" placeholder="Preset name" maxLength={64} value={name}
        onChange={e=>setName(e.target.value)}/>
      <button disabled={!name.trim()}>Save preset</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {items.map(p=><div key={p.name}>
      <button onClick={()=>{apply(p);setName(p.name)}}>{p.name}</button>
      <button aria-label={'Delete preset '+p.name} onClick={()=>save(true,p.name)}>Delete</button>
    </div>)}
  </details>
}





