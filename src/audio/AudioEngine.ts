import {makeFilter,valid,type Profile} from './parametric'
export const frequencies = [31,62,125,250,500,1000,2000,4000,8000,16000]
export type Settings = { gains:number[], preamp:number }

export function createFilters(context: BaseAudioContext) {
  return frequencies.map(frequency => {
    const filter = context.createBiquadFilter()
    filter.type = 'peaking'
    filter.frequency.value = frequency
    filter.Q.value = 1.4
    return filter
  })
}


export type DSP = Settings & { enabled:boolean, profile:Profile|null }
export function graph(ctx:BaseAudioContext,settings:DSP) {
  const {profile,gains,enabled,preamp}=settings
  const input=ctx.createGain(), mix=ctx.createGain()
  // If the actual output rate is lower than the preview rate, bypass invalid presets.
  const allowed=profile && valid(profile,ctx.sampleRate)
  const levels=profile ? (allowed && enabled ? profile.bands : []) : []
  const filters=profile ? levels.map(b=>b.enabled ? makeFilter(ctx,b) : null) : createFilters(ctx)
  input.gain.value=10**((profile ? allowed ? profile.preamp : 0 : preamp)/20)
  let last:AudioNode=input
  filters.forEach((filter,i)=>{
    if (!filter) return
    if (!profile && filter instanceof BiquadFilterNode) filter.gain.value=enabled?gains[i]:0
    last.connect(filter)
    last=filter
  })
  last.connect(mix)
  return {input,filters,mix,profile,enabled}
}
type Graph=ReturnType<typeof graph>

export class AudioEngine {
  readonly context=new AudioContext()
  private source:MediaElementAudioSourceNode
  private output=this.context.createGain()
  current?:Graph
  private previous?:Graph
  private queued?:DSP
  private until=0
  private timer?:number
  private meter?: AudioWorkletNode
  private closed = false
  readonly peaks = new EventTarget()
  peak: number | null = null
  unavailable = false


  constructor(element:HTMLAudioElement) {
    this.source=this.context.createMediaElementSource(element)
    this.output.connect(this.context.destination)
    void this.monitor(this.output)
  }

  analysisSource(post:boolean):AudioNode {
    return post ? this.output : this.source
  }

  private async monitor(output: AudioNode) {
    const fail = () => {
      this.unavailable = true
      this.peaks.dispatchEvent(new Event('change'))
    }
    try {
      await this.context.audioWorklet.addModule(new URL('./peak-meter.js',document.baseURI).href)
      if (this.closed) return
      const meter = new AudioWorkletNode(this.context,'sample-peak',{numberOfOutputs:0})
      this.meter = meter
      meter.onprocessorerror = fail
      meter.port.onmessage = ({data}) => {
        this.peak = data
        this.peaks.dispatchEvent(new Event('change'))
      }
      output.connect(meter)
    } catch { fail() }
  }


  update(settings:DSP) {
    this.queued=settings
    this.flush()
  }

  private flush=()=>{
    if (this.closed || !this.queued && !this.previous) return
    const now=this.context.currentTime
    clearTimeout(this.timer)
    // Keep only one pending edit. Use audio time so suspension cannot truncate a fade.
    if (this.previous && now<this.until) {
      this.timer=window.setTimeout(this.flush,Math.max(15,(this.until-now)*1000))
      return
    }
    if (this.previous) {
      this.source.disconnect(this.previous.input)
      this.previous.mix.disconnect()
      this.previous=undefined
    }
    const settings=this.queued
    if (!settings) return
    this.queued=undefined
    const old=this.current
    if (old?.profile && settings.profile && old.profile.bands===settings.profile.bands &&
        old.enabled===settings.enabled && valid(settings.profile,this.context.sampleRate)) {
      // A preamp-only change must preserve the filter history.
      old.input.gain.setTargetAtTime(10**(settings.profile.preamp/20),now,0.02)
      old.profile=settings.profile
    } else if (old && !old.profile && !settings.profile) {
      old.enabled=settings.enabled
      old.input.gain.setTargetAtTime(10**(settings.preamp/20),now,0.02)
      old.filters.forEach((filter,i)=>{
        if (filter && filter instanceof BiquadFilterNode)
          filter.gain.setTargetAtTime(settings.enabled?settings.gains[i]:0,now,0.02)
      })
    } else {
      const next=graph(this.context,settings)
      if (old) next.mix.gain.value=0
      this.source.connect(next.input)
      next.mix.connect(this.output)
      if (old) {
        // Complementary linear gains preserve unity for identical signals.
        const start=this.context.currentTime+0.008
        this.until=start+0.035
        old.mix.gain.setValueAtTime(1,start).linearRampToValueAtTime(0,this.until)
        next.mix.gain.setValueAtTime(0,start).linearRampToValueAtTime(1,this.until)
        this.previous=old
        this.timer=window.setTimeout(this.flush,50)
      }
      this.current=next
    }
    this.peaks.dispatchEvent(new Event('response'))
  }

  close() {
    this.closed=true
    clearTimeout(this.timer)
    this.meter?.port.close()
    void this.context.close()
  }
}




