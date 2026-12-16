import {useMemo} from 'react'
import {catalog} from '../services/catalog'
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
  navigate:Navigate,upload:()=>void,iem:string,dsp:DSP,select:(track:Track,order?:Track[])=>void}
export function Overview({current,engine,playing,tracks,lists,navigate,upload,iem,dsp,select}:Props){
  const {profile,enabled,preamp}=dsp
  const {albums,artists}=useMemo(()=>catalog(tracks),[tracks])
  const albumCount=albums.length
  const bypass=typeof AudioContext==='undefined' || !enabled || (profile && !valid(profile,engine?.context.sampleRate??48000))
  return <div className="overview">
    {tracks.length>0 && <>
      <section className="home-shelf home-tracks">
        <header><h2>Quick picks</h2><button onClick={()=>navigate('library')}>View library <ArrowUpRight/></button></header>
        <div className="home-track-grid">{tracks.slice(0,16).map(t=>
          <button key={t.id} className="home-track" onClick={()=>select(t,tracks)} aria-label={'Play '+t.title+' '+(t.artist||'Unknown Artist')}>
            <Cover thumbnail blob={t.cover}/><span><strong>{t.title}</strong><small>{t.artist||'Unknown Artist'}</small></span>
          </button>)}</div>
      </section>
      <section className="home-shelf">
        <header><h2>Your albums</h2><button onClick={()=>navigate('library')}>View library <ArrowUpRight/></button></header>
        <div className="home-albums">{albums.slice(0,24).map(a=>
          <button key={a.id} className="home-album" onClick={()=>select(a.tracks[0],a.tracks)} aria-label={'Play album '+a.title+' '+a.artist}>
            <Cover blob={a.cover}/><strong>{a.title}</strong><small>{a.artist}</small>
          </button>)}</div>
      </section>
      <section className="home-shelf">
        <header><h2>Artists</h2></header>
        <div className="home-albums home-artists">{artists.slice(0,24).map(a=>
          <button key={a.id} className="home-album" onClick={()=>select(a.tracks[0],a.tracks)} aria-label={'Play artist '+a.name+' '+a.tracks.length+' tracks'}>
            <Cover blob={a.albums[0]?.cover}/><strong>{a.name}</strong><small>{a.tracks.length} tracks</small>
          </button>)}</div>
      </section>
    </>}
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
