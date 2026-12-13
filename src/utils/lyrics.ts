import type {LyricLine,LyricsData} from '../types'

export function parseLyrics(input:string):LyricsData {
  const lines:LyricLine[]=[], plain:LyricLine[]=[]
  let offset=0
  for (const raw of input.split(/\r\n?|\n/)) {
    const meta=/^\[offset:\s*([+-]?\d+)\]/i.exec(raw.trim())
    if (meta) {offset=Number(meta[1]);continue}
    const stamps=[...raw.matchAll(/\[(\d{1,4}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g)]
    if(plain.length+lines.length+Math.max(1,stamps.length)>10000)throw Error('Lyrics exceed 10,000 lines')
    if(!stamps.length){
      if(raw.trim() && !/^\[(ar|ti|al|by|re|ve|length):/i.test(raw)) plain.push({text:raw})
      continue
    }
    const text=raw.slice(raw.lastIndexOf(stamps.at(-1)![0])+stamps.at(-1)![0].length).trim()
    for(const [,m,s,ms] of stamps)
      lines.push({text,time:Number(m)*60000+Number(s)*1000+Number((ms??'').padEnd(3,'0'))})
  }
  return {lines:lines.length?lines.sort((a,b)=>a.time!-b.time!):plain,offset:Number.isSafeInteger(offset)?offset:0}
}

// Upper bound works equally well on normal playback and backward seeks.
export function activeLine(lines:LyricLine[],ms:number){
  let lo=0,hi=lines.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(lines[mid].time!<=ms) lo=mid+1
    else hi=mid
  }
  return lo-1
}
