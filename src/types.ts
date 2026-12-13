import type { Profile } from './audio/parametric'

export type SourceInfo = {
  duration?:number, container?:string, codec?:string, sampleRate?:number, bitsPerSample?:number, bitrate?:number
}
export type LyricLine = {text:string, time?:number}
export type LyricsData = {lines:LyricLine[], offset:number}
export type TrackLyrics = LyricsData & {id:string, origin:string}
export type Measurement = [number,number][]
export type IEM = {
  id:string, name:string, brand:string, drivers:string, impedance:string, sensitivity:string,
  notes:string, photo:string, curve:Measurement, preset:string
}
export type NamedPreset = Profile & {name:string}

