import {useEffect,useRef,useState} from 'react'
import type {AudioEngine} from '../audio/AudioEngine'
import {visualize,type View} from '../services/analyzer'
import {useVisible} from '../hooks/useVisible'

export function Analyzer({engine,playing,preview=false}:{preview?:boolean,engine:AudioEngine|null,playing:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null), readings=useRef<HTMLDivElement>(null)
  const visible=useVisible(canvas)
  const [mode,setMode]=useState<View>('Spectrum')
  const [size,setSize]=useState(4096)
  const [smooth,setSmooth]=useState(0.65)
  const [post,setPost]=useState(true)
  useEffect(()=>{
    if(!playing){
      const el=canvas.current!
      el.getContext('2d')?.clearRect(0,0,el.width,el.height)
      readings.current!.textContent=''
    }
    if(engine && visible && playing)
      return visualize(engine,canvas.current!,readings.current!,post,mode,size,smooth)
  },[engine,visible,playing,post,mode,size,smooth])
  return <>
    {!preview && <><div className="options">
      <select aria-label="Visualization" value={mode} onChange={e=>setMode(e.target.value as View)}>
        {['Spectrum','Waveform','Stereo'].map(v=><option key={v}>{v}</option>)}
      </select>
      <select aria-label="Signal tap" value={post?'post':'pre'} onChange={e=>setPost(e.target.value==='post')}>
        <option value="pre">Pre-DSP</option><option value="post">Post-DSP</option>
      </select>
      <select aria-label="FFT size" value={size} onChange={e=>setSize(+e.target.value)}>
        {[1024,2048,4096,8192,16384].map(n=><option key={n} value={n}>FFT {n}</option>)}
      </select>
    </div>
    <label>Smoothing {smooth}<input type="range" min="0" max="0.95" step="0.05" value={smooth}
      onChange={e=>setSmooth(+e.target.value)}/></label>
    </>}
    <div className="screen">
    <canvas role="img" ref={canvas} aria-label={mode+' analyzer'}/>
    {typeof AudioContext==='undefined'?<p>Web Audio unavailable.</p>:!playing && <p>Play a track for live analysis.</p>}
    </div>
    <div hidden={preview} className="readings" ref={readings}/>
  </>
}

