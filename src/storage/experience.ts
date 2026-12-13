import type { IEM, TrackLyrics } from '../types'

type Records = {iems:IEM, lyrics:TrackLyrics}
export type Database = IDBDatabase | undefined

// Resolve writes only after commit, including quota failures that abort the transaction.
function operation<T>(db:Database,name:keyof Records,mode:IDBTransactionMode,
  run:(store:IDBObjectStore)=>IDBRequest<T>) {
  return new Promise<T>((resolve,reject)=>{
    if(!db) throw Error('Local storage unavailable')
    const tx=db.transaction(name,mode)
    const request=run(tx.objectStore(name))
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=()=>reject(tx.error)
  })
}
export const getIEMs=(db:Database):Promise<IEM[]>=>operation(db,'iems','readonly',s=>s.getAll())
export const getLyrics=(db:Database,id:string):Promise<TrackLyrics|undefined>=>
  operation(db,'lyrics','readonly',s=>s.get(id))
export function put<K extends keyof Records>(db:Database,name:K,item:Records[K]){
  return operation(db,name,'readwrite',s=>s.put(item))
}
export function remove(db:Database,name:keyof Records,id:string){
  return operation(db,name,'readwrite',s=>s.delete(id))
}
