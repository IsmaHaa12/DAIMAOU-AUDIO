import type {Progress} from './utils/importProgress'
import { useEffect, useRef, useState } from 'react'
import { loadLibrary, openLibrary, applyChange, type Track, type Playlist } from './library'

export function useLibrary() {
  const db = useRef<IDBDatabase | undefined>(undefined)
  const [tracks, setTracks] = useState<Track[]>([])
  const [lists, setLists] = useState<Playlist[]>([])
  const [busy, setBusy] = useState(true)
  const [notice, setNotice] = useState('')
  const [session, setSession] = useState(false)

  useEffect(() => {
    let closed = false
    openLibrary().then(async connection => {
      if (closed) return connection.close()
      db.current = connection
      const data = await loadLibrary(connection)
      setTracks(data.tracks)
      setLists(data.lists)
    }).catch(error => {
      setNotice(String(error))
      db.current?.close()
      db.current = undefined
      setSession(true)
    }).finally(() => setBusy(false))
    return () => { closed = true; db.current?.close() }
  }, [])

  async function change(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setNotice('')
    try { await action() }
    catch (error) { setNotice('Changes failed. Check browser storage. ' + String(error)) }
    finally { setBusy(false) }
  }

  function importFiles(files:File[],signal:AbortSignal,report:(progress:Progress)=>void) {
    return change(async()=>{
      const {importMusic}=await import('./services/importMusic')
      const result=await importMusic({files,tracks,signal,report,db:db.current,
        sessionOnly:()=>{
          db.current?.close()
          db.current=undefined
          setSession(true)
        },
        commit:batch=>setTracks(old=>old.concat(batch))
      })
      const {imported,duplicates,skipped,reason,cancelled,session}=result
      setNotice([
        cancelled?'Import cancelled.':'',
        'Imported '+imported+' \u00b7 Duplicates skipped '+duplicates,
        skipped?' / Invalid or over 2 GiB: '+skipped:'',
        reason,session?'Session only. Changes will be lost on reload.':''
      ].filter(Boolean).join(' '))
    })
  }

  function edit(list: Playlist, remove = false) {
    return change(async () => {
      if(db.current){
        setLists(await applyChange(db.current,{list,previous:lists.find(l=>l.id===list.id),remove}))
        return
      }
      const rest = lists.filter(l => l.id !== list.id)
      setLists(remove ? rest : [...rest, list])
    })
  }

  function removeTracks(selected: Track[]) {
    const ids=new Set(selected.map(t=>t.id))
    if(!ids.size)return
    return change(async () => {
      const next=db.current?await applyChange(db.current,{trackIds:[...ids]}):
        lists.map(l=>({...l,ids:l.ids.filter(id=>!ids.has(id))}))
      setLists(next)
      setTracks(old=>old.filter(t=>!ids.has(t.id)))
    })
  }

  function removeTrack(track: Track) { return removeTracks([track]) }

  return { database:db.current, tracks, lists, busy, notice, session, importFiles, edit, removeTrack, removeTracks }
}


