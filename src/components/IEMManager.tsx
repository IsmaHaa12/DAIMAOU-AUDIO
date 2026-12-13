import {textFile} from '../utils/imports'
import {Headphones,Plus,Pencil,X,Copy,Download,Trash2,SlidersVertical} from 'lucide-react'
import {useEffect,useRef,useState} from 'react'
import {getIEMs,put,remove,type Database} from '../storage/experience'
import {emptyIEM,photo,presets,readIEM} from '../services/iem'
import {parseMeasurement} from '../utils/measurement'
import {download} from '../utils/download'
import type {IEM} from '../types'
import {valid,type Profile} from '../audio/parametric'
import {LocalFile} from './Section'
import {Measurements} from './Measurements'

const fields={name:'IEM name',brand:'Brand',drivers:'Driver configuration',impedance:'Impedance (Ω)',sensitivity:'Sensitivity (include unit)'}

export function IEMManager({db,apply,rate,active,activate}:{active?:Pick<IEM,'id'|'name'>,activate:(value?:Pick<IEM,'id'|'name'>)=>void,db:Database,apply:(p:Profile)=>void,rate:number}){
  const [items,setItems]=useState<IEM[]>([])
  const [draft,setDraft]=useState(emptyIEM)
  const [compare,setCompare]=useState<string[]>([])
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const [available,setAvailable]=useState(presets)
  const selected=items.some(p=>p.id===draft.id)
  const dialog=useRef<HTMLDialogElement>(null)
  const [editing,setEditing]=useState(false)
  const measured=items.filter(p=>p.curve.length)
  const shown=measured.filter(p=>compare.includes(p.id))
  function open(p:IEM){
    setMessage('')
    setDraft(p)
    setEditing(true)
  }
  useEffect(()=>{
    if(editing){
      dialog.current?.showModal()
      dialog.current?.querySelector('input')?.focus()
    }
  },[editing])
  function applyLinked(item:IEM){
    const p=presets().find(p=>p.name===item.preset)
    if(!p||!valid(p,rate)){setMessage('Preset missing or invalid for this sample rate');return}
    activate({id:item.id,name:item.name})
    apply({bands:p.bands,preamp:p.preamp})
    setMessage('Applied '+p.name)
  }
  useEffect(()=>{
    if(db) getIEMs(db).then(setItems).catch(e=>setMessage(String(e)))
  },[db])
  useEffect(()=>{
    const refresh=()=>setAvailable(presets())
    window.addEventListener('peq-presets',refresh)
    window.addEventListener('storage',refresh)
    return ()=>{
      window.removeEventListener('peq-presets',refresh)
      window.removeEventListener('storage',refresh)
    }
  },[])
  async function run(fn:()=>Promise<void>){
    setMessage('')
    setBusy(true)
    try {await fn()} catch(e){setMessage(String(e))}
    finally{setBusy(false)}
  }
  async function save(p:IEM){
    if(!p.name.trim()) throw Error('Name required')

    await put(db,'iems',p)
    if(active?.id===p.id) activate({id:p.id,name:p.name})
    setItems(old=>[...old.filter(t=>t.id!==p.id),p])
    if(p.curve.length)setCompare([p.id])
    dialog.current?.close()
    setMessage('Profile saved')
  }
  if(!db) return <p>IndexedDB required for profiles.</p>
  const actions=<div className="device-actions">
    <button disabled={busy} className="primary" onClick={()=>open(emptyIEM())}><Plus/>Add IEM</button>
    <LocalFile label="Import Profile" accept=".json" disabled={busy} read={file=>run(async()=>{
      if(file.size>10*1024*1024) throw Error('Profile exceeds 10 MiB')
      await save(await readIEM(await textFile(file,/\.(json)$/i)))
    })}/>
  </div>
  return <>
    {!items.length?<div className="empty"><Headphones/><h3>Build your listening collection</h3>
      <p>Add an IEM or import a local JSON profile to get started.</p>{actions}</div>:
      <header className="collection-head"><h2>Collection · {items.length}</h2>{actions}</header>}
    {!editing && <p role="status">{message}</p>}
    <div className="showcase">
      {items.map(p=><article key={p.id} className={active?.id===p.id?'chosen':''}>
        <button className="product" disabled={busy} aria-label={'Edit '+p.name} title={'Edit '+p.name} onClick={()=>open(p)}>
          {p.photo?<img src={p.photo} alt=""/>:<Headphones/>}
          {p.brand && <small>{p.brand}</small>}
          <strong>{p.name}<Pencil/></strong>
          <span>{[p.drivers,p.impedance && p.impedance+' Ω',p.sensitivity].filter(Boolean).join(' · ')}</span>
          <small>{p.preset?'PEQ / '+p.preset:'No linked preset'}</small>
        </button>
        <div className="device-actions">
          <button aria-pressed={active?.id===p.id} onClick={()=>activate(active?.id===p.id?undefined:{id:p.id,name:p.name})}>
            {active?.id===p.id?'Active IEM':'Set active'}
          </button>
          {p.preset && <button title={'Apply '+p.preset} aria-label={'Apply linked PEQ for '+p.name} onClick={()=>applyLinked(p)}><SlidersVertical/>Apply</button>}
        </div>
      </article>)}
    </div>
    {measured.length>0 && <div className="options">Compare
      {measured.map(p=><button key={p.id} aria-pressed={compare.includes(p.id)} onClick={()=>
        setCompare(compare.includes(p.id)?compare.filter(id=>id!==p.id):[...compare,p.id])}>{p.name}</button>)}
    </div>}
    <Measurements items={shown}/>
    <dialog ref={dialog} className="iem-editor" aria-labelledby="editor-title"
      onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>setEditing(false)}>
      {editing && <>
      <header><h2 id="editor-title">{selected?'Edit IEM':'Add IEM'}</h2>
        <button disabled={busy} aria-label="Close editor" title="Close without saving" onClick={()=>{setMessage('');dialog.current?.close()}}><X/></button>
      </header>
      <fieldset className="iem" disabled={busy}>
      <div className="iem-fields">
        {(Object.keys(fields) as (keyof typeof fields)[]).map(key=>
          <label key={key}>{fields[key]}<input value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}
        <label>Notes<textarea aria-label="Notes" value={draft.notes} onChange={e=>setDraft({...draft,notes:e.target.value})}/></label>
      </div>
      {draft.photo && <img className="iem-photo" src={draft.photo} alt={draft.name+' IEM'}/>}
      <div className="options">
        <LocalFile label="IEM photo" accept="image/png,image/jpeg,image/webp" read={file=>run(async()=>{
          setDraft({...draft,photo:await photo(file)})
        })}/>
        {draft.photo && <button onClick={()=>setDraft({...draft,photo:''})}>Remove photo</button>}
        <LocalFile label="Import measurement" accept=".csv,.txt" read={file=>run(async()=>{
          if(file.size>4*1024*1024) throw Error('Measurement exceeds 4 MiB')
          setDraft({...draft,curve:parseMeasurement(await textFile(file,/\.(csv|txt)$/i))})
        })}/>
        {draft.curve.length>0 && <button onClick={()=>setDraft({...draft,curve:[]})}>Clear curve</button>}
      </div>
      <div className="options">
        <select aria-label="Linked PEQ" value={draft.preset} onChange={e=>setDraft({...draft,preset:e.target.value})}>
          <option value="">Link PEQ preset</option>
          {draft.preset && !available.some(p=>p.name===draft.preset) && <option value={draft.preset}>Missing · {draft.preset}</option>}
          {available.map(p=><option key={p.name}>{p.name}</option>)}
        </select>
      </div>
      {draft.curve.length>0 && <Measurements items={[draft]}/>}
      <p role="status">{message}</p>
      <div className="options">
        {selected && <button onClick={()=>{setMessage('');setDraft({...draft,id:crypto.randomUUID(),name:draft.name+' copy'})}}><Copy/>Duplicate IEM</button>}
        <button disabled={!draft.name.trim()} onClick={()=>download('DAIMAOU-IEM.json',JSON.stringify(draft,null,2))}><Download/>Export IEM JSON</button>
        {selected && <button className="danger" onClick={()=>{if(confirm('Delete '+draft.name+'?')) void run(async()=>{
          await remove(db,'iems',draft.id)
          if(active?.id===draft.id) activate()
          setItems(items.filter(p=>p.id!==draft.id))
          setCompare(compare.filter(id=>id!==draft.id))
          dialog.current?.close()
        })}}><Trash2/>Delete IEM</button>}
      </div>
      <button className="primary" disabled={!draft.name.trim()} onClick={()=>run(()=>save(draft))}>Save IEM</button>
      </fieldset>
      </>}
    </dialog>
  </>
}
