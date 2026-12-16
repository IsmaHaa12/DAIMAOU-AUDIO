import {MusicImport} from './components/MusicImport'
﻿import {usePlayback} from './hooks/usePlayback'
import type {IEM} from './types'
import {Overview} from './pages/Overview'
import {Shell,type Page} from './layout/Shell'
import {Analyzer} from './components/Analyzer'
import {useImmersive} from './hooks/useImmersive'
import {useSource} from './hooks/useSource'

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useLibrary } from './useLibrary'

import { Player } from './components/Player'

const MusicLibrary=lazy(()=>import('./pages/Library').then(m=>({default:m.MusicLibrary})))
const NowPlaying=lazy(()=>import('./pages/NowPlaying').then(m=>({default:m.NowPlaying})))
const IEMManager=lazy(()=>import('./components/IEMManager').then(m=>({default:m.IEMManager})))
const Equalizer=lazy(()=>import('./components/Equalizer'))

const compactQuery = '(max-width:740px), (max-width:960px) and (max-height:480px)'

export default function App() {
  const library=useLibrary()
  const {database,tracks,lists,busy,session,importFiles}=library
  const {audio,engine,playing,controls,error,setError,setPlaying,current,select,
    listId,setListId,chooseCollection,queue,playbackQueue,dsp,editor}=usePlayback(tracks,lists)
  const sourceTrack=useSource(current)
  const [iem,setIem]=useState<Pick<IEM,'id'|'name'>>()
  const [imports,setImports]=useState(0)
  const [page,setPage] = useState<Page>('overview')
  const [visited,visit]=useState<Partial<Record<Page,boolean>>>({})
  const [jump,setJump]=useState<{id:string}>()
  const [compact,setCompact] = useState(()=>matchMedia(compactQuery).matches)
  useEffect(()=>{
    const media = matchMedia(compactQuery)
    const sync = ()=>setCompact(media.matches)
    media.addEventListener('change',sync)
    return ()=>media.removeEventListener('change',sync)
  },[])
  const {immersive,toggle}=useImmersive()
  const upload = useRef<HTMLInputElement>(null)
  function navigate(id:Page) {
    if(immersive && id!=='now') void toggle()
    visit(old=>old[id]?old:{...old,[id]:true})
    setJump(undefined)
    setPage(id)
    document.querySelector('.scroll-area')?.scrollTo(0,0)
    document.querySelector<HTMLElement>('.page-title h1')?.focus({preventScroll:true})
  }
  function shortcut(id:'lyrics'|'signal'){
    navigate('now')
    setJump({id})
  }
  const chooseFiles=()=>upload.current?.click()
  const inline = compact && page==='now'
  const player = <Player shortcut={shortcut} inline={inline} audio={audio} current={current} playing={playing} open={()=>navigate('now')}
      previous={controls.previous} next={controls.next} toggle={playing?controls.pause:controls.play}/>
  return <Shell immersive={immersive} page={page} navigate={navigate} player={!inline && player} playing={playing}
    busy={busy} session={session} upload={<MusicImport input={upload} busy={busy} run={importFiles}
      showLibrary={()=>{
        setListId('')
        setImports(n=>n+1)
        navigate('library')
      }}/>}>
    <audio ref={audio} onError={e=>{if(e.currentTarget.error)setError('Unable to decode this audio file. Check format and browser support.')}} preload="metadata" onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
      onEmptied={()=>{setPlaying(false);setError('')}}
      onEnded={()=>{setPlaying(false);controls.next?.()}}/>
    {error && <p className="error" role="alert">{error}</p>}

    {page==='overview' && <Overview {...{current,playing,tracks,navigate,select}} iem={iem?.name??''} lists={lists.length}
        engine={engine} upload={chooseFiles} dsp={dsp}/>}
    <Suspense fallback={<p role="status">Loading workspace...</p>}>
      {page==='now' && <NowPlaying jump={jump} track={sourceTrack} db={database} engine={engine}
          {...{audio,playing,immersive,toggle}} player={inline && player} upload={chooseFiles} queue={playbackQueue} select={select} close={()=>navigate('overview')}/>}
      <div hidden={page!=="lab"}>{visited.lab && <Equalizer {...editor} engine={engine}/>}</div>
      <section className="panel feature scope" hidden={page!=="analyzer"}><Analyzer engine={engine} playing={playing}/></section>
      <section className="panel feature devices" hidden={page!=="iem"}>
        {visited.iem && <IEMManager active={iem} activate={setIem} db={database} rate={engine?.context.sampleRate??48000}
          apply={p=>{editor.setPeq(p);editor.setParametric(true);editor.setEnabled(true)}}/>}
      </section>
      <div hidden={page!=='library'}>
        {visited.library && <MusicLibrary active={page==='library'} key={imports} library={library} queue={queue} current={current} select={select}
          playing={playing} listId={listId} collection={chooseCollection} upload={chooseFiles}/>}
      </div>
    </Suspense>
  </Shell>
}
