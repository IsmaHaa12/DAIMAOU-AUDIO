import type {Measurement} from '../types'

export function normalize(points:unknown):Measurement{
  if(!Array.isArray(points)||points.length>50000) throw Error('Maximum 50,000 points')
  const groups=new Map<number,{total:number,count:number}>()
  points.forEach((pair,i)=>{
    if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite)||
       pair[0]<=0||pair[0]>1000000||Math.abs(pair[1])>500)
      throw Error('Invalid frequency or dB at point '+(i+1))
    const [hz,db]=pair
    const group=groups.get(hz)??{total:0,count:0}
    group.total+=db
    group.count++
    groups.set(hz,group)
  })
  if(groups.size<2) throw Error('At least two distinct positive frequencies required')
  return [...groups].sort(([a],[b])=>a-b).map(([hz,g])=>[hz,g.total/g.count])
}

export function parseMeasurement(text:string):Measurement{
  const points:Measurement=[]
  let scale=1
  text.split(/\r\n?|\n/).forEach((raw,i)=>{
    const line=raw.trim()
    if(!line||/^[#*]/.test(line)) return
    if(!points.length && /^"?freq(?:uency)?\b/i.test(line)){
      scale=/khz/i.test(line)?1000:1
      return
    }
    const parts=line.split(line.includes(';')?/\s*;\s*/:line.includes(',')?/\s*,\s*/:/\s+/)
      .map(p=>p.replace(/^"|"$/g,'').trim().replace(',','.'))
    if(parts.length!==2 || parts.some(p=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(p)))
      throw Error('Line '+(i+1)+' requires frequency and dB')
    points.push([Number(parts[0])*scale,Number(parts[1])])
  })
  return normalize(points)
}

// Interpolate in log frequency only inside measured coverage, never extrapolate.
export function reference(points:Measurement){
  const i=points.findIndex(([f])=>f>=1000)
  if(i<0) return
  const [f,v]=points[i]
  if(f===1000) return v
  if(!i) return
  const [a,b]=points[i-1]
  return b+(v-b)*Math.log(1000/a)/Math.log(f/a)
}
