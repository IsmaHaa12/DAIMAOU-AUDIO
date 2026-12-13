import {useEffect,useState} from 'react'
import {graph,type AudioEngine,type DSP} from '../audio/AudioEngine'
import {center,minPreamp} from '../audio/parametric'

export const color=(i:number)=>'hsl('+((i*137+155)%360)+' 78% 70%)'
export const hz=(f:number)=>f>=1000?f/1000+'k':String(f)
export const signed=(v:number)=>(v>0?'+':'')+v
const x=(f:number)=>Math.log10(f/20)/3*100

function measure(nodes:ReturnType<typeof graph>) {
  const rate=nodes.input.context.sampleRate
  // Preserve the graphic EQ grid. Add dense samples and exact centers for high-Q PEQ.
  const count=nodes.profile?2400:300
  const centers=nodes.profile?.bands.map(center)??[]
  const axis=[...new Set([...Array.from({length:count+1},(_,i)=>20*10**(3*i/count)),...centers])]
    .filter(f=>f>=20 && f<=Math.min(20000,rate/2)).sort((a,b)=>a-b)
  // Headroom includes the inaudible ends of the digital passband, including DC.
  const points=Float32Array.from([...axis,0,rate/2,...Array.from({length:4096},(_,i)=>
    rate/4*(1-Math.cos(Math.PI*i/4096)))])
  const mag=new Float32Array(points.length), phase=new Float32Array(points.length)
  const sum=new Float64Array(points.length)
  const curves=nodes.filters.map(filter=>{
    if (!filter) return []
    filter.getFrequencyResponse(points,mag,phase)
    // Cascaded magnitudes multiply, so their dB gains add.
    for(let i=0;i<points.length;i++) sum[i]+=20*Math.log10(Math.max(1e-35,mag[i]))
    return Array.from(mag.subarray(0,axis.length),m=>20*Math.log10(Math.max(1e-35,m)))
  })
  const preamp=20*Math.log10(nodes.input.gain.value)
  const total=axis.map((_,i)=>sum[i]+preamp)
  const peak=Math.max(0,...sum)
  return {axis,curves,total,recommended:-Math.ceil(Math.max(0,peak-1e-5)*10)/10}
}

export function Response({engine,gains,enabled,preamp,profile,apply}:DSP & {
  engine:AudioEngine|null, apply:(v:number)=>void
}) {
  const [preview]=useState(()=>new OfflineAudioContext(1,1,48000))
  const [data,setData]=useState(()=>measure(graph(preview,{gains,enabled,preamp,profile})))
  useEffect(()=>{
    let timers:number[]=[]
    const refresh=()=>{
      timers.forEach(clearTimeout)
      const nodes=engine?.current??graph(preview,{gains,enabled,preamp,profile})
      const sample=()=>setData(measure(nodes))
      sample()
      if(engine && (!nodes.profile || Math.abs(20*Math.log10(nodes.input.gain.value)-nodes.profile.preamp)>0.001)) timers=[50,140,320].map(t=>window.setTimeout(sample,t))
    }
    refresh()
    engine?.peaks.addEventListener('response',refresh)
    engine?.context.addEventListener('statechange',refresh)
    return ()=>{
      timers.forEach(clearTimeout)
      engine?.peaks.removeEventListener('response',refresh)
      engine?.context.removeEventListener('statechange',refresh)
    }
  },[engine,preview,gains,enabled,preamp,profile])
  const {axis,total,curves,recommended}=data
  const high=Math.max(12,...total,...curves.map(c=>Math.max(...c)))
  const low=Math.min(-12,...total,...curves.map(c=>Math.min(...c)))
  const step=Math.max(6,Math.ceil((high-low)/36)*6)
  const top=Math.ceil(high/step)*step, bottom=Math.floor(low/step)*step
  const points=(values:number[])=>values.map((v,i)=>(3*x(axis[i])).toFixed(5)+','+((top-v)/(top-bottom)*100).toFixed(5)).join(' ')
  return <>
    <div className="legend">Frequency response <span>{engine?'Filter + preamp':'Preview · 48 kHz'} / dB</span></div>
    <div className="chart" role="img" aria-label="Combined EQ and preamp response, logarithmic frequency">
      {Array.from({length:(top-bottom)/step+1},(_,i)=>top-i*step).map(db =>
        <i key={db} style={{top:(top-db)/(top-bottom)*100+'%'}}><b>{signed(db)}</b></i>)}
      {[20,50,100,200,500,1000,2000,5000,10000,20000].map(f =>
        <em key={f} style={{left:x(f)+'%'}}><b>{hz(f)}</b></em>)}
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" fill="none">
        {curves.map((c,i)=>c.length && c.some(v=>Math.abs(v)>0.001)?
          <path key={i} d={'M'+points(c).replaceAll(' ',' L')} stroke={color(i)} opacity=".65" vectorEffect="non-scaling-stroke"/>:null)}
        <polyline stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" points={points(total)}/>
      </svg>
    </div>
    <div className="headroom">
      <button disabled={!Number.isFinite(recommended)||recommended < (profile?minPreamp:-24)}
        onClick={()=>apply(recommended)}>Apply Recommended Preamp</button>
      <output>{recommended} dB</output>
      <small>Estimated from active filters. True peaks may still clip.</small>
    </div>
  </>
}

