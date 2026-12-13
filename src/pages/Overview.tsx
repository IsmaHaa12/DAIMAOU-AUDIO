import {useMemo} from 'react'
import {albumKey} from '../utils/albumKey'
﻿import {ArrowUpRight,AudioLines,Disc3,Library,SlidersVertical} from 'lucide-react'
import {Cover} from '../components/Player'
import {Analyzer} from '../components/Analyzer'
import {Peak} from '../components/DspControls'
import {presets as builtins} from '../audio/builtins'
import {presets} from '../services/iem'
import {valid} from '../audio/parametric'
import type {Track} from '../library'
import type {AudioEngine,DSP,Settings} from '../audio/AudioEngine'
import type {Navigate} from '../layout/Shell'

function matching({profile,preamp,gains}:DSP){
  if(profile) return presets().find(p=>p.preamp===profile.preamp &&
    JSON.stringify(p.bands)===JSON.stringify(profile.bands))?.name??'Custom'
  const match=(p:Settings)=>p.preamp===preamp && p.gains.every((g,i)=>g===gains[i])
  try {
    const saved=JSON.parse(localStorage.getItem('daimaou.dsp.presets.v1')??'[]')
    const name=saved.find(match)?.name
    if(typeof name==='string')return name
  }catch{ /* Local storage may be unavailable. */ }
  return Object.keys(builtins).find(k=>match({gains:builtins[k],preamp:-Math.max(0,...builtins[k])}))??'Custom'
}

type Props={current?:Track,engine:AudioEngine|null,playing:boolean,tracks:Track[],lists:number,
  navigate:Navigate,upload:()=>void,iem:string,dsp:DSP}
export function Overview({current,engine,playing,tracks,lists,navigate,upload,iem,dsp}:Props){
  const {profile,enabled,preamp}=dsp
  const albumCount=useMemo(()=>new Set(tracks.map(albumKey)).size,[tracks])
  const bypass=typeof AudioContext==='undefined' || !enabled || (profile && !valid(profile,engine?.context.sampleRate??48000))
  return <div className="overview">
    <section className="panel hero">
      <Cover blob={current?.cover}/>
      <div className="hero-copy">
        <small><Disc3/> Now playing</small>
        <h2>{current?.title??'No track selected'}</h2>
        <p>{current?[current.artist,current.album].filter(Boolean).join(' · '):'Choose local audio to start listening.'}</p>
        <button className="primary" onClick={current?()=>navigate('now'):upload}>
          {current?'Open player':'Choose local files'}<ArrowUpRight/>
        </button>
      </div>
    </section>
    <section className="panel summary-dsp">
      <header><h2><SlidersVertical/>DSP status</h2><small className={engine&&!bypass?'live':''}>{bypass?'Bypass':engine?'On':'Ready'}</small></header>
      <dl>
        <dt>Equalizer</dt><dd>{profile?'Parametric':'Graphic'}</dd>
        <dt>Preset</dt><dd>{bypass?'Bypassed':matching(dsp)}</dd>
        <dt>Preamp</dt><dd>{profile?.preamp??preamp} dB</dd>
        <dt>IEM profile</dt><dd>{iem||'None selected'}</dd>
      </dl>
      <Peak engine={engine}/>
      <button onClick={()=>navigate('lab')}>Open Audio Laboratory <ArrowUpRight/></button>
    </section>
    <section className="panel monitor">
      <header><h2><AudioLines/>Spectrum</h2><button onClick={()=>navigate('analyzer')}>Live analyzer <ArrowUpRight/></button></header>
      <Analyzer preview engine={engine} playing={playing}/>
    </section>
    <section className="panel collection">
      <header><h2><Library/>Collection</h2></header>
      <div>{[[tracks.length,'Tracks'],[albumCount,'Albums'],[lists,'Playlists']].map(([n,key])=>
        <span key={key}><b>{n}</b><small>{key}</small></span>)}</div>
      <button onClick={()=>navigate('library')}>Browse library <ArrowUpRight/></button>
    </section>
  </div>
}
