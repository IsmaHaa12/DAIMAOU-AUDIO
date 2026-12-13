import {useEffect,useState} from 'react'
import type {AudioEngine} from '../audio/AudioEngine'
import {valid} from '../audio/parametric'
import type {Track} from '../library'
import {Peak} from './DspControls'

const number=new Intl.NumberFormat('en-US',{maximumFractionDigits:3})
function quantity(value:number|undefined,unit:string){
  if(!value || !Number.isFinite(value) || value<=0)return ''
  return number.format(value/1000)+' '+unit
}

function Group({title,rows}:{title:string,rows:string[][]}){
  return <section>
    <h3>{title}</h3>
    <dl>{rows.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value||'Unknown'}</dd></div>)}</dl>
  </section>
}

export function SignalPath({track,engine}:{track:Track,engine:AudioEngine|null}){
  const [,refresh]=useState(0)
  useEffect(()=>{
    if(!engine) return
    const sync=()=>refresh(n=>n+1)
    const timer=setInterval(()=>{if(!document.hidden)sync()},350)
    engine.peaks.addEventListener('response',sync)
    return ()=>{clearInterval(timer);engine.peaks.removeEventListener('response',sync)}
  },[engine])
  const s=track.source
  const graph=engine?.current
  const rate=engine?.context.sampleRate
  const rejected=graph?.profile && rate && !valid(graph.profile,rate)
  const container=s?.container?.trim(),codec=s?.codec?.trim()
  const format=container?.toLowerCase()===codec?.toLowerCase()?container:[container,codec].filter(Boolean).join(' · ')
  return <div className="signal">
    <Group title="Source audio" rows={[
      ['Format',format||track.file.type],
      ['Sample rate',quantity(s?.sampleRate,'kHz')],
      ['Bit depth',s?.bitsPerSample && Number.isFinite(s.bitsPerSample) && s.bitsPerSample>0?s.bitsPerSample+' bit':''],
      ['Bitrate',quantity(s?.bitrate,'kbps')]
    ]}/>
    <Group title="Browser processing" rows={[
      ['AudioContext',rate?quantity(rate,'kHz')+' · '+engine?.context.state:'Not started'],
      ['EQ',graph?(graph.profile?'Parametric':'Graphic')+(graph.enabled&&!rejected?' · ON':' · bypass'):''],
      ['Preamp',graph?(20*Math.log10(graph.input.gain.value)).toFixed(2)+' dB':''],
      ['Active filters',graph?String(graph.enabled?graph.filters.filter(Boolean).length:0):''],
      ['Output',typeof AudioContext==='undefined'?'Browser media element':engine?'Browser → system audio':'Not started']
    ]}/>
    <Peak engine={engine}/>
    <p>Hardware output format is not reported by the browser.</p>
  </div>
}
