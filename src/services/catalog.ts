import type {Track} from '../library'
import {albumCredit,albumKey,normalizeName} from '../utils/albumKey'

export const categories=['Tracks','Albums','Artists','Playlists'] as const
export type Category=typeof categories[number]
const preference='daimaou.library.category'
export function lastCategory():Category{
  try{return categories.find(c=>c===localStorage.getItem(preference))??'Albums'}
  catch{return 'Albums'}
}
export function remember(category:Category){
  try{localStorage.setItem(preference,category)}catch{ /* Private session */ }
}

export const format=(t:Track)=>t.source?.container||t.file.type.split('/')[1]?.toUpperCase()||''
export const compare=new Intl.Collator('en',{numeric:true,sensitivity:'base'}).compare
const stable=(a:string,b:string)=>a<b?-1:a>b?1:0

// Untagged discs belong to disc 1. Within a disc unnumbered files follow numbered ones.
function order(a:Track,b:Track){
  return (a.discNumber??1)-(b.discNumber??1) ||
    (a.trackNumber??Infinity)-(b.trackNumber??Infinity) ||
    compare(a.file.name,b.file.name) || stable(a.id,b.id)
}

export type Album={
  id:string,title:string,artist:string,tracks:Track[],formats:string[],
  duration?:number,year?:number,cover?:Blob
}
export type Artist={id:string,name:string,albums:Album[],tracks:Track[]}

export function catalog(tracks:Track[]){
  const grouped=new Map<string,Album>()
  for(const track of tracks){
    const id=albumKey(track)
    let album=grouped.get(id)
    if(!album){
      album={id,title:track.album.trim()||'Unknown Album',artist:albumCredit(track)||'Unknown Artist',tracks:[],formats:[]}
      grouped.set(id,album)
    }
    album.tracks.push(track)
  }
  const albums=[...grouped.values()].sort((a,b)=>compare(a.title,b.title)||compare(a.artist,b.artist)||stable(a.id,b.id))
  const artists=new Map<string,Artist>()
  for(const album of albums){
    const members=album.tracks.sort(order)
    album.cover=members.find(t=>t.cover)?.cover
    album.formats=[...new Set(members.map(format).filter(Boolean))]
    const years=new Set(members.map(t=>t.year).filter(Boolean))
    if(years.size===1)album.year=[...years][0]
    const seconds=members.map(t=>t.source?.duration??0)
    if(seconds.every(n=>n>0 && Number.isFinite(n)))album.duration=seconds.reduce((sum,n)=>sum+n,0)

    // One appearance per artist and track, even if both credits name the same artist.
    for(const t of members){
      const names=[...(t.artists?.length?t.artists:[t.artist]),t.albumArtist]
        .map(s=>s?.trim()).filter((s):s is string=>!!s)
      if(!names.length)names.push('')
      for(const name of names){
        const id=JSON.stringify(normalizeName(name))
        let artist=artists.get(id)
        if(!artist){
          artist={id,name:name||'Unknown Artist',albums:[],tracks:[]}
          artists.set(id,artist)
        }
        if(artist.albums.at(-1)!==album)artist.albums.push(album)
        if(artist.tracks.at(-1)!==t)artist.tracks.push(t)
      }
    }
  }
  return {albums,artists:[...artists.values()].sort((a,b)=>compare(a.name,b.name)||stable(a.id,b.id))}
}

export function shuffled(tracks:Track[]){
  const result=tracks.slice()
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[result[i],result[j]]=[result[j],result[i]]
  }
  if(result.length>1 && result.every((t,i)=>t===tracks[i]))result.push(result.shift()!)
  return result
}
