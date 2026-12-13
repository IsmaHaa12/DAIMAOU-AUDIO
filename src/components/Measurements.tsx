import {useState} from 'react'
import {reference} from '../utils/measurement'
import type {IEM} from '../types'
import {color,hz} from './Response'

export function Measurements({items}:{items:IEM[]}){
  const [relative,setRelative]=useState(false)
  if(!items.length) return null
  const curves=items.map(item=>{
    const base=relative?reference(item.curve):0
    return base===undefined?[]:item.curve.map(([f,v])=>[f,v-base])
  })
  let low=Infinity,high=-Infinity,start=Infinity,end=0
  for(const curve of curves) for(const [f,v] of curve){
    low=Math.min(low,v);high=Math.max(high,v)
    start=Math.min(start,f);end=Math.max(end,f)
  }
  const x=(f:number)=>100*Math.log(f/start)/Math.log(end/start)
  const span=Math.max(1,high-low)
  return <div className="measurements">
    <button aria-pressed={relative} onClick={()=>setRelative(!relative)}>Align at 1 kHz</button>
    {curves.map((curve,i)=><p key={items[i].id} style={{color:color(i)}}>{items[i].name}
      {!curve.length?' · missing 1 kHz coverage':''}</p>)}
    {end>start && <>
      <div className="chart" role="img" aria-label="IEM measurement comparison">
        {[0,1,2,3,4].map(i=><i key={i} style={{top:i*25+'%'}}><b>{+(high-i*span/4).toFixed(1)}</b></i>)}
        {[0,1,2,3,4].map(i=><em key={i} style={{left:i*25+'%'}}><b>{hz(Math.round(start*(end/start)**(i/4)))}</b></em>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
          {curves.map((curve,i)=>curve.length>0 && <polyline key={items[i].id}
            stroke={color(i)} vectorEffect="non-scaling-stroke" strokeWidth="2"
            points={curve.map(([f,v])=>x(f)+','+100*(high-v)/span).join(' ')}/>)}
        </svg>
      </div>
      <small>Frequency (Hz, log) · {relative?'relative ':''}dB</small>
    </>}
  </div>
}
