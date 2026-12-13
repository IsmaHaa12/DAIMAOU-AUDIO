import { Peak, SavedPresets } from './DspControls'
import Parametric from './Parametric'
import {Response,hz,signed} from './Response'
import type {Profile} from '../audio/parametric'
import { SlidersVertical, Power } from 'lucide-react'
import { frequencies, type AudioEngine } from '../audio/AudioEngine'

import {presets} from '../audio/builtins'
type Props = {

  profile:Profile|null, setPeq:(p:Profile)=>void, setParametric:(on:boolean)=>void
  gains:number[], setGains:(v:number[])=>void, enabled:boolean, setEnabled:(v:boolean)=>void,
  preamp:number, setPreamp:(v:number)=>void, engine:AudioEngine|null
}
export default function Equalizer(props:Props) {
  const {gains,setGains,enabled,setEnabled,preamp,setPreamp} = props
  const {profile,setPeq,setParametric}=props
  const level=profile?.preamp??preamp
  const apply=(v:number)=>profile?setPeq({...profile,preamp:v}):setPreamp(v)
  return <section className="panel lab">
    <header><h2><SlidersVertical/>Equalizer</h2>
      <button aria-pressed={enabled} onClick={()=>setEnabled(!enabled)}><Power/>EQ {enabled?'ON':'OFF'}</button>
    </header>
    <div className="presets modes">
      <button aria-pressed={!profile} onClick={()=>setParametric(false)}>Graphic EQ</button>
      <button aria-pressed={!!profile} onClick={()=>setParametric(true)}>Parametric EQ</button>
    </div>
    <div className="gain-strip"><label className="pre">Preamp<input aria-label="Preamp" type="range" min={Math.min(-24,level)}
      max={profile?24:0} step="0.1" value={level} onChange={e=>apply(Number(e.target.value))}/>
      <output>{Number(level.toFixed(3))} dB</output></label><Peak engine={props.engine}/></div>
    {typeof OfflineAudioContext!=='undefined'?<Response {...props} apply={apply}/>:<p>Response preview unavailable</p>}
    {profile?<Parametric profile={profile} rate={props.engine?.context.sampleRate??48000} change={setPeq}/>:<>
    <div className="presets">{Object.entries(presets).map(([name,v])=>
      <button key={name} aria-pressed={preamp===-Math.max(0,...v) && v.every((n,i)=>n===gains[i])} onClick={()=>{setGains([...v]);setPreamp(-Math.max(0,...v))}}>{name}</button>)}</div>
    <div className="bands">{frequencies.map((f,i)=><label key={f}>
      <output>{signed(gains[i])}</output>
      <input aria-label={f+' Hz gain'} aria-valuetext={gains[i]+' dB'} type="range" min="-12" max="12"
        value={gains[i]} disabled={!enabled} onChange={e=>setGains(gains.map((g,j)=>i===j?Number(e.target.value):g))}/>
      {hz(f)}
    </label>)}</div>
    </>}
    <div className="dsp-status">

      {profile?<SavedPresets key="peq" settings={profile} apply={p=>setPeq({bands:p.bands,preamp:p.preamp})}/>:
      <SavedPresets key="graphic" settings={{gains,preamp}} apply={p=>{setGains([...p.gains]);setPreamp(p.preamp)}}/>}
    </div>

  </section>
}







