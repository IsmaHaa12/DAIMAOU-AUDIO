import {textFile} from '../utils/imports'
import {download} from '../utils/download'
import {useState} from 'react'
import {Trash2, RotateCcw} from 'lucide-react'
import {exportText,issue,maxHz,neutral,parsePreset,types,valid,type Band,type Profile} from '../audio/parametric'
import {color} from './Response'

type Props={profile:Profile, rate:number, change:(p:Profile)=>void}
const names={PK:'Peaking',LSC:'Low Shelf',HSC:'High Shelf',LS:'Low Shelf · corner',HS:'High Shelf · corner'}

function Numeric({value,label,min,max,commit}:{
  value:number,label:string,min:number,max:number,commit:(n:number)=>void
}) {
  const [draft,setDraft]=useState<string|null>(null)
  return <input aria-label={label} type="number" required min={min} max={max} step="any"
    value={draft??value} onChange={e=>setDraft(e.target.value)}
    onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
    onBlur={e=>{
      if (e.target.validity.valid) commit(e.target.valueAsNumber)
      else e.target.reportValidity()
      setDraft(null)
    }}/>
}

function Importer({profile,rate,change}:Props) {
  const [preview,setPreview]=useState<ReturnType<typeof parsePreset>>()
  const [busy,setBusy]=useState(false)
  async function read(file:File) {
    setBusy(true)
    setPreview(undefined)
    try {
      if(file.size>128*1024) throw Error('Preset exceeds 128 KiB')
      const text=await textFile(file,/\.(txt|json)$/i)
      if(file.name.toLowerCase().endsWith('.json')){
        const data=JSON.parse(text)
        if(!valid(data,rate)) throw Error('Invalid JSON profile or filter limits')
        setPreview({profile:{bands:data.bands,preamp:data.preamp},errors:[]})
      } else setPreview(parsePreset(text,rate))
    } catch(e) {setPreview({profile:{bands:[],preamp:0},errors:[String(e)]})}
    finally {setBusy(false)}
  }
  return <>
    <div className="presets">
      <label className="file-picker">Import TXT / JSON
        <input type="file" aria-label="Import EQ preset" accept=".txt,.json" disabled={busy}
          onChange={e=>{
            const file=e.target.files?.[0]
            if(file) void read(file)
            e.target.value=''
          }}/>
      </label>
      <button onClick={()=>download('DAIMAOU-PEQ.txt',exportText(profile))}>Export TXT</button>
      <button onClick={()=>download('DAIMAOU-PEQ.json',JSON.stringify(profile,null,2))}>Export JSON</button>
    </div>
    {preview && <div className="preview">
      <strong>Import preview · Preamp {preview.profile.preamp} dB</strong>
      {preview.profile.bands.map((b,i)=><p key={i}>{i+1}. {b.enabled?'ON':'OFF'} {b.type} · {b.frequency} Hz · {b.gain} dB · Q {b.q}</p>)}
      {preview.errors.map((err,i)=><p role="alert" key={i}>{err}</p>)}
      <div className="presets">
        <button disabled={!!preview.errors.length||!valid(preview.profile,rate)}
          onClick={()=>{change(preview.profile);setPreview(undefined)}}>Apply import</button>
        <button onClick={()=>setPreview(undefined)}>Cancel</button>
      </div>
    </div>}
  </>
}

export default function Parametric(props:Props) {
  const {profile,rate,change}=props
  const {bands}=profile
  const [error,setError]=useState('')
  function replace(next:Band[]) {
    setError('')
    change({...profile,bands:next})
  }
  return <div className="peq">
    <Importer {...props}/>
    <div className="presets">
      <button disabled={bands.length>=20} onClick={()=>replace([...bands,neutral()])}>Add filter</button>
      <button onClick={()=>{if(confirm('Reset all parametric filters and preamp?')){
        setError('')
        change({bands:[],preamp:0})
      }}}>Reset all</button>
      <small>{bands.length}/20</small>
    </div>
    {error && <p role="alert">{error}</p>}
    {!valid(profile,rate) && <p role="alert">Preset bypassed. Check frequencies against {rate/2} Hz Nyquist.</p>}
    <div role="table" aria-label="Parametric filters">
      {bands.map((b,i)=>{
        const id=i+1
        function edit(patch:Partial<Band>) {
          const next={...b,...patch}
          const problem=issue(next,rate)
          if(problem) {setError('Filter '+id+' · '+problem);return}
          replace(bands.map((item,j)=>i===j?next:item))
        }
        return <div role="row" className="filter-row" key={i}>
          <div role="cell" className="filter-title">
            <button style={{color:color(i)}} aria-pressed={b.enabled} title={(b.enabled?'Bypass':'Enable')+' filter '+id} aria-label={'Enable filter '+id}
              onClick={()=>edit({enabled:!b.enabled})}>{id} {b.enabled?'ON':'OFF'}</button>
            <select aria-label={'Type '+id} value={b.type} onChange={e=>edit({type:e.target.value as Band['type']})}>
              {types.map(type=><option key={type} value={type}>{names[type]}</option>)}
            </select>
            <button title={'Reset filter '+id} aria-label={'Reset filter '+id} onClick={()=>edit(neutral())}><RotateCcw/></button>
            <button title={'Delete filter '+id} aria-label={'Delete filter '+id} onClick={()=>replace(bands.filter((_,j)=>i!==j))}><Trash2/></button>
          </div>
          <div role="cell" className="params">
            <label>Hz<Numeric label={'Frequency '+id} min={20} max={maxHz(rate)} value={b.frequency} commit={frequency=>edit({frequency})}/></label>
            <label>dB<Numeric label={'Gain '+id} min={-24} max={24} value={b.gain} commit={gain=>edit({gain})}/></label>
            <label>Q<Numeric label={'Q '+id} min={0.1} max={20} value={b.q} commit={q=>edit({q})}/></label>
          </div>
        </div>
      })}
    </div>
  </div>
}

