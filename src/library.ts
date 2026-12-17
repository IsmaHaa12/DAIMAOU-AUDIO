import {imageValid} from './utils/imports'
import {parseLyrics} from './utils/lyrics'
import type {SourceInfo,LyricsData} from './types'


export type Track = {
  id: string
  file: File
  title: string
  artist: string
  album: string
  albumArtist?:string
  artists?:string[]
  compilation?:boolean
  releaseId?:string
  trackNumber?:number
  discNumber?:number
  year?:number
  cover?: Blob
  source?: SourceInfo
  embedded?: LyricsData
}
export type Playlist = { id: string; name: string; ids: string[] }

export function identity(file: File) {
  return JSON.stringify([file.name, file.size, file.lastModified])
}

export async function readTrack(file: File): Promise<Track> {
  const track = { id: identity(file), file, title: file.name, artist: '', album: '' }
  try {
    const {parseBlob}=await import('./services/metadata')
    const { common,format } = await parseBlob(file,{maxMemoryAllocation:32*1024**2,maxMetadataEntries:10000})
    const {container,codec,sampleRate,bitsPerSample,bitrate}=format
    const source={duration:format.duration,container,codec,sampleRate,bitsPerSample,bitrate}
    const tags=common.lyrics??[]
    const synced=tags.find(t=>t.timeStampFormat===2 && t.syncText?.length)
    const text=tags.find(t=>t.text)?.text ?? tags[0]?.syncText?.map(l=>l.text).join('\n')
    const embedded=synced && synced.syncText.length<=10000 ? {offset:0,lines:synced.syncText.map(l=>({text:l.text,time:l.timestamp}))
      .filter(l=>Number.isFinite(l.time)).sort((a,b)=>a.time!-b.time!)} : text?parseLyrics(text):undefined
    const picture = common.picture?.[0]
    const cover = picture && /^image\/(jpeg|png|webp)$/i.test(picture.format)
      ? new Blob([new Uint8Array(picture.data)], { type: picture.format }) : undefined
    const positive=(n?:number)=>n && Number.isInteger(n) && n>0?n:undefined
    return { ...track, albumArtist:common.albumArtist,artists:common.artists,
      compilation:common.compilation,releaseId:common.mbReleaseId,
      trackNumber:positive(common.trackNumber),discNumber:positive(common.discNumber),
      year:positive(common.year),title: common.title || file.name, artist: common.artist || '',
      album: common.album || '', cover:cover && await imageValid(cover)?cover:undefined,source,embedded }
  } catch {
    // Browser codecs can still decode files with unsupported or malformed tags.
    return track
  }
}

export function openLibrary() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('daimaou-audio', 2)
    request.onupgradeneeded = () => {
      for(const name of ['tracks','lists','iems','lyrics']){
        if(!request.result.objectStoreNames.contains(name))
          request.result.createObjectStore(name,{keyPath:'id'})
      }
    }
    let blocked=false
    request.onblocked=()=>{
      blocked=true
      reject(Error('Close other DAIMAOU tabs and reload to upgrade storage'))
    }
    request.onsuccess = () => {
      if(blocked) return request.result.close()
      request.result.onversionchange=()=>request.result.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  })
}

export function loadLibrary(db: IDBDatabase) {
  return new Promise<{tracks: Track[]; lists: Playlist[]}>((resolve, reject) => {
    const tx = db.transaction(['tracks', 'lists'])
    const tracks = tx.objectStore('tracks').getAll()
    const lists = tx.objectStore('lists').getAll()
    tx.oncomplete = () => resolve({ tracks: tracks.result, lists: lists.result })
    tx.onabort = () => reject(tx.error)
  })
}

export function saveTracks(db:IDBDatabase, tracks:Track[]) {
  return new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('tracks','readwrite')
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
    try{
      for(const track of tracks)tx.objectStore('tracks').add(track)
    }catch(error){
      // A synchronous cloning error must also roll back earlier requests.
      tx.abort()
      reject(error)
    }
  })
}

type Change={trackId:string}|{trackIds:string[]}|{list:Playlist,previous?:Playlist,remove:boolean}

// Read and modify the latest memberships in one transaction. A second tab
// may have changed or deleted a playlist since this view was loaded.
export function applyChange(db:IDBDatabase,change:Change){
  return new Promise<Playlist[]>((resolve,reject)=>{
    const tx=db.transaction(['tracks','lists','lyrics'],'readwrite')
    const store=tx.objectStore('lists')
    const tracks=tx.objectStore('tracks')
    const read=store.getAll()
    let lists:Playlist[]=[]
    tx.oncomplete=()=>resolve(lists)
    tx.onabort=()=>reject(tx.error??Error('Collection changed. Reload and retry.'))
    read.onsuccess=()=>{
      lists=read.result
      if('trackId' in change || 'trackIds' in change){
        const ids=new Set('trackId' in change?[change.trackId]:change.trackIds)
        for(const id of ids){
          tracks.delete(id)
          tx.objectStore('lyrics').delete(id)
        }
        for(const list of lists){
          if(!list.ids.some(id=>ids.has(id)))continue
          list.ids=list.ids.filter(key=>!ids.has(key))
          store.put(list)
        }
        return
      }
      const {list,previous,remove}=change
      const current=lists.find(l=>l.id===list.id)
      if(remove){
        store.delete(list.id)
        lists=lists.filter(l=>l.id!==list.id)
      }else if(!previous){
        store.add(list)
        lists.push(list)
      }else if(!current){
        // Never resurrect a playlist another tab removed.
        tx.abort()
      }else{
        const before=new Set(previous.ids)
        const after=new Set(list.ids)
        const ids=new Set(current.ids.filter(id=>!before.has(id)||after.has(id)))
        for(const id of after){
          if(before.has(id))continue
          const key=tracks.getKey(id)
          key.onsuccess=()=>{if(key.result===undefined)tx.abort()}
          ids.add(id)
        }
        current.ids=[...ids]
        store.put(current)
      }
    }
  })
}
