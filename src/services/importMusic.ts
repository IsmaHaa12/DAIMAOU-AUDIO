import {readTrack,saveTracks,type Track} from '../library'
import {audioCandidate,probeAudio} from '../utils/imports'

import {initial,type Progress} from '../utils/importProgress'
const prefix='audio-v1:'
const hashes=new WeakMap<File,string>()

// Fixed-size blocks keep the working set bounded even for multi-gigabyte tracks.
// The block size and digest order are part of the ID format.
async function fingerprint(file:File,signal:AbortSignal){
  const cached=hashes.get(file)
  if(cached)return cached
  const block=2**21
  const digests=new Uint8Array(32*Math.ceil(file.size/block))
  for(let offset=0;offset<file.size;offset+=block){
    signal.throwIfAborted()
    const data=await file.slice(offset,offset+block).arrayBuffer()
    const digest=await crypto.subtle.digest('SHA-256',data)
    digests.set(new Uint8Array(digest),32*(offset/block))
  }
  const root=await crypto.subtle.digest('SHA-256',digests)
  const id=prefix+Array.from(new Uint8Array(root),v=>v.toString(16).padStart(2,'0')).join('')
  hashes.set(file,id)
  return id
}

type Options={
  files:File[],tracks:Track[],db?:IDBDatabase,signal:AbortSignal,
  report:(progress:Progress)=>void,sessionOnly:()=>void,commit:(tracks:Track[])=>void
}

export async function importMusic({files,tracks,db,signal,report,sessionOnly,commit}:Options){
  const p=initial(files.length)
  p.session=!db
  const known=new Set(tracks.map(t=>t.id))
  const legacy=new Map<number,File[]>()
  for(const track of tracks){
    if(track.id.startsWith(prefix))continue
    const group=legacy.get(track.file.size)??[]
    group.push(track.file)
    legacy.set(track.file.size,group)
  }
  const update=()=>report({...p})
  const stopped=()=>signal.aborted || !!p.reason
  async function prepare(file:File){
    try{
      if(!await audioCandidate(file))return
      signal.throwIfAborted()
      const id=await fingerprint(file,signal)
      if(known.has(id))return id
      // Detach directory picker metadata. Paths are used only for progress.
      const local=file.webkitRelativePath?new File([file],file.name,{type:file.type,lastModified:file.lastModified}):file
      const track=await readTrack(local)
      signal.throwIfAborted()
      if(!track.source?.sampleRate && !await probeAudio(local))return
      return {...track,id}
    }catch{return}
  }
  async function persist(batch:Track[]):Promise<void>{
    if(!batch.length || stopped())return
    if(db){
      try{await saveTracks(db,batch)}
      catch(error){
        const name=error instanceof Error?error.name:'Storage error'
        if(name==='QuotaExceededError'){
          p.reason='QuotaExceededError. Storage full. Free space and retry.'
          return
        }
        if(name==='UnknownError' && /blob|file data/i.test(String(error))){
          db=undefined
          p.session=true
          sessionOnly()
        }else if(batch.length>1){
          // An aborted transaction committed nothing. Isolate bad records.
          const middle=Math.floor(batch.length/2)
          await persist(batch.slice(0,middle))
          await persist(batch.slice(middle))
          return
        }else{
          if(name==='ConstraintError')p.duplicates++
          else {p.skipped++;known.delete(batch[0].id)}
          return
        }
      }
    }
    p.imported+=batch.length
    commit(batch)
    update()
  }
  try{
    if(!crypto.subtle)throw Error('Import requires HTTPS or localhost for content checks.')
    for(let start=0;start<files.length && !stopped();start+=16){
      const batch:Track[]=[]
      const group=files.slice(start,start+16)
      for(let i=0;i<group.length && !stopped();i+=2){
        const pair=group.slice(i,i+2)
        p.file=pair.map(f=>f.webkitRelativePath||f.name).join(' · ')
        update()
        // Only hash legacy records of a matching size, without rewriting their keys.
        for(const file of pair){
          const existing=legacy.get(file.size)
          if(!existing)continue
          for(const old of existing)known.add(await fingerprint(old,signal))
          legacy.delete(file.size)
        }
        const results=await Promise.all(pair.map(prepare))
        if(stopped())break
        for(const item of results){
          if(!item){p.skipped++;continue}
          p.valid++
          if(typeof item==='string'||known.has(item.id)){p.duplicates++;continue}
          batch.push(item)
          known.add(item.id)
        }
      }
      await persist(batch)
      update()
      // Let input and paint run between transactions, including duplicate-only batches.
      await new Promise(resolve=>setTimeout(resolve,0))
    }
  }catch(error){if(!signal.aborted)p.reason=String(error)}
  p.cancelled=signal.aborted
  p.file=''
  update()
  return p
}
