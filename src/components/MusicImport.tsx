import {useEffect,useRef,useState,type RefObject} from 'react'
import {createPortal} from 'react-dom'
import {ChevronDown,FileAudio,FolderOpen,Import} from 'lucide-react'
import {initial,processed,type Progress} from '../utils/importProgress'
import type {useLibrary} from '../useLibrary'
import '../styles/import.css'

type Props={
  input:RefObject<HTMLInputElement|null>
  busy:boolean
  run:ReturnType<typeof useLibrary>['importFiles']
  showLibrary:()=>void
}

export function MusicImport({input,busy,run,showLibrary}:Props){
  const root=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const folder=useRef<HTMLInputElement>(null)
  const job=useRef<AbortController|null>(null)
  const [menu,setMenu]=useState(false)
  const [supported]=useState(()=>'webkitdirectory' in document.createElement('input'))
  const [progress,report]=useState<Progress>()
  const [title,setTitle]=useState('')
  const [visible,show]=useState(false)
  const [stopping,stop]=useState(false)
  const running=!!job.current
  useEffect(()=>()=>{
    job.current?.abort()
  },[])
  useEffect(()=>{
    if(!menu)return
    const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setMenu(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[menu])
  function pick(directory:boolean){
    setMenu(false)
    trigger.current?.focus()
    const picker=directory?folder.current:input.current
    picker?.click()
  }
  async function start(el:HTMLInputElement,directory:boolean){
    if(job.current||busy)return
    const files=Array.from(el.files??[])
    el.value=''
    if(!files.length && !directory)return
    const controller=new AbortController()
    job.current=controller
    setMenu(false)
    setTitle(directory?files[0]?.webkitRelativePath?.split('/')[0]||'Selected folder':'Music files')
    report(initial(files.length))
    stop(false)
    show(directory||files.length>1)
    showLibrary()
    try{await run(files,controller.signal,report)}
    finally{
      job.current=null
      if(!directory)show(false)
      report(old=>old && {...old})
    }
  }
  const done=progress?processed(progress):0
  const percent=progress?.total?Math.floor(done*100/progress.total):running?0:100
  function hide(){
    show(false)
    trigger.current?.focus({preventScroll:true})
  }
  return <div ref={root} className="music-import"
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMenu(false)}}
    onKeyDown={e=>{if(e.key==='Escape'){setMenu(false);trigger.current?.focus()}}}>
    <button className="primary" ref={trigger} disabled={busy&&!running}
      aria-expanded={running?visible:menu} onClick={()=>running?show(true):setMenu(!menu)}>
      <Import/>{running?'Import '+percent+'%':'Import music'}<ChevronDown/>
    </button>
    {menu && <div className="import-options">
      <button onClick={()=>pick(false)}><FileAudio/>Import files</button>
      {supported?<button onClick={()=>pick(true)}><FolderOpen/>Import folder</button>:
        <p>Folder selection unavailable. Select multiple files instead.</p>}
    </div>}
    <input ref={input} hidden multiple type="file" disabled={busy} aria-label="Music files"
      accept="audio/*,.flac,.wav,.mp3,.m4a,.ogg" onChange={e=>void start(e.currentTarget,false)}/>
    {supported && <input ref={folder} hidden multiple type="file" disabled={busy} aria-label="Music folder"
      {...{webkitdirectory:''}} onChange={e=>void start(e.currentTarget,true)}/>}
    {progress && visible && createPortal(
      <dialog open className="import-progress" aria-labelledby="import-title"
        onKeyDown={e=>{if(e.key==='Escape')hide()}}>
        <header><h2 id="import-title">{running?'Importing music':progress.cancelled?'Import cancelled':
          progress.reason?'Import stopped':'Import complete'}</h2>
          <button onClick={hide}>{running?'Minimize':'Close'}</button>
        </header>
        <strong>{title}</strong>
        <p className="import-file">{progress.file || (progress.total?'':'No files found')}</p>
        <div className="import-meter"><progress aria-label="Import progress" max={100} value={percent}/>{percent}%</div>
        <dl>{Object.entries({'Files found':progress.total,'Valid audio':progress.valid,
          Imported:progress.imported,Duplicates:progress.duplicates,'Skipped / failed':progress.skipped,
          Remaining:progress.total-done}).map(([key,value])=>
          <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        {!running && <p role="status">{progress.reason || (!progress.valid&&!progress.cancelled?'No valid audio found.':'')}</p>}
        {progress.session && <p>Session only. Changes will be lost on reload.</p>}
        {running && <button disabled={stopping} onClick={()=>{stop(true);job.current?.abort()}}>
          {stopping?'Stopping…':'Cancel import'}
        </button>}
      </dialog>,document.body)}
  </div>
}
