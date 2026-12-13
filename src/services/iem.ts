import {imageValid} from '../utils/imports'
import {normalize} from '../utils/measurement'
import type {IEM,NamedPreset} from '../types'
import {valid} from '../audio/parametric'

export const emptyIEM=():IEM=>({id:crypto.randomUUID(),name:'',brand:'',drivers:'',impedance:'',
  sensitivity:'',notes:'',curve:[],photo:'',preset:''})

export async function readIEM(text:string){
  const raw=JSON.parse(text)
  const item=emptyIEM()
  for(const field of ['name','brand','drivers','impedance','sensitivity','notes','preset','photo'] as const){
    if(typeof raw?.[field]!=='string') throw Error('Missing or invalid '+field)
    item[field]=raw[field]
  }
  if(!item.name.trim()) throw Error('Name required')
  if(item.photo && !/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(item.photo))
    throw Error('Expected embedded PNG, JPEG or WebP')
  if(item.photo){
    if(item.photo.length>4*1024**2+32)throw Error('Photo exceeds 3 MiB')
    const [header,data]=item.photo.split(',')
    const blob=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:header.slice(5,-7)})
    if(blob.size>3*1024**2 || !await imageValid(blob))throw Error('Invalid photo')
  }
  if(!Array.isArray(raw.curve)) throw Error('Invalid measurement')
  if(raw.curve.length) item.curve=normalize(raw.curve)
  return item
}

export async function photo(file:File){
  if(file.size>3*1024**2 || !await imageValid(file))throw Error('Invalid image or exceeds 3 MiB / 24 MP')
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result))
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function presets():NamedPreset[]{
  try {
    const entries=JSON.parse(localStorage.getItem('daimaou.peq.v1')??'[]')
    return entries.filter((p:NamedPreset)=>typeof p?.name==='string' && valid(p,Infinity))
  }catch{return []}
}
