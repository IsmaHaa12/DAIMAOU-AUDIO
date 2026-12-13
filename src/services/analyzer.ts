import type {AudioEngine} from '../audio/AudioEngine'
export type View='Spectrum'|'Waveform'|'Stereo'
const db=(v:number)=>20*Math.log10(v)
const format=(v:number)=>Number.isFinite(v)?v.toFixed(1):'−∞'

export function visualize(engine:AudioEngine,canvas:HTMLCanvasElement,readout:HTMLElement,
  post:boolean,mode:View,size:number,smoothing:number){
  const ctx=engine.context
  const source=engine.analysisSource(post)
  // These outputs terminate at AnalyserNodes. Never connect them to the destination.
  const split=ctx.createChannelSplitter(2)
  const channels=['L','R'].map((name,i)=>{
    const node=ctx.createAnalyser()
    node.fftSize=size
    node.smoothingTimeConstant=smoothing
    split.connect(node,i)
    return {node,name,wave:new Float32Array(size),bins:new Float32Array(size/2),
      hold:-Infinity,until:0,color:i?'#50D69A':'#A78BFA'}
  })
  source.connect(split)
  const pen=canvas.getContext('2d')!
  let frame=0, last=-Infinity
  const rate=ctx.sampleRate
  const limit=Math.min(20000,rate/2)
  const log=(f:number)=>Math.log(f/20)/Math.log(limit/20)
  function render(now:number){
    frame=requestAnimationFrame(render)
    if(now-last<1000/30) return
    last=now
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w || !h) return
    const scale=Math.min(devicePixelRatio,2)
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale)
      canvas.height=Math.round(h*scale)
    }
    pen.setTransform(scale,0,0,scale,0,0)
    pen.clearRect(0,0,w,h)
    const height=h-24
    pen.font='11px monospace'
    const ticks=mode==='Spectrum'?[20,100,1000,10000,20000]:mode==='Stereo'?[-60,-45,-30,-15,0]:[]
    for(const tick of ticks){
      if(tick>limit) continue
      const x=w*(mode==='Spectrum'?log(tick):1+tick/60)
      pen.fillStyle='#332e40'
      pen.fillRect(x,0,1,height)
      pen.fillStyle='#afa8c2'
      pen.fillText(tick>=1000?tick/1000+'k':String(tick),Math.min(w-22,Math.max(0,x-10)),h-6)
    }
    if(mode==='Spectrum'){
      for(const db of [0,-25,-50,-75,-100]){
        pen.fillStyle='#332e40'
        pen.fillRect(0,-db*height/100,w,1)
        pen.fillStyle='#afa8c2'
        pen.fillText(db+' dB',4,Math.max(11,-db*height/100-3))
      }
    }
    const labels=channels.map(({node,wave,bins,name,color},i)=>{
      const channel=channels[i]
      node.getFloatTimeDomainData(wave)
      let square=0,peak=0
      for(const value of wave){square+=value*value;peak=Math.max(peak,Math.abs(value))}
      const rms=db(Math.sqrt(square/size))
      if(db(peak)>=channel.hold || now>=channel.until){
        channel.hold=db(peak)
        channel.until=now+1500
      }
      let frequency=''
      pen.strokeStyle=pen.fillStyle=color
      pen.beginPath()
      if(mode==='Stereo'){
        const y=height*(0.15+i*0.5)
        const pos=(v:number)=>Math.min(w-2,Math.max(0,w*(1+v/60)))
        pen.fillRect(0,y,pos(rms),22)
        if(Number.isFinite(channel.hold)) pen.fillRect(pos(channel.hold),y-4,2,30)
      }else if(mode==='Spectrum'){
        node.getFloatFrequencyData(bins)
        let best=-Infinity,bin=0
        for(let j=Math.ceil(20*size/rate);j<bins.length && j*rate/size<=limit;j++){
          if(bins[j]>best){best=bins[j];bin=j}
          pen.lineTo(w*log(j*rate/size),height*Math.max(0,Math.min(1,-bins[j]/100)))
        }
        pen.stroke()
        frequency=best>-100?' · '+Math.round(bin*rate/size)+' Hz':''
      }else{
        // Retain extrema per pixel so a narrow transient remains visible.
        for(let x=0;x<w;x++){
          let min=Infinity,max=-Infinity
          for(let j=Math.floor(x*size/w);j<Math.ceil((x+1)*size/w);j++){
            min=Math.min(min,wave[j]);max=Math.max(max,wave[j])
          }
          const center=height*(i*0.5+0.25)
          pen.moveTo(x,center-max*height/4)
          pen.lineTo(x,center-min*height/4+1)
        }
        pen.stroke()
        pen.fillText((1000*size/rate).toFixed(1)+' ms',4,h-6)
      }
      return name+' · RMS '+format(rms)+' · Hold '+format(channel.hold)+' dBFS'+frequency
    })
    readout.textContent=labels.join('\n')
  }
  frame=requestAnimationFrame(render)
  return ()=>{
    cancelAnimationFrame(frame)
    source.disconnect(split)
    split.disconnect()
  }
}

