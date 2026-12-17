import {useState,type ReactNode} from 'react'
import {Play,Shuffle,AudioLines,Ellipsis,ListMusic} from 'lucide-react'
import {Cover,time} from './Player'
import type {Track} from '../library'
import {format,shuffled,type Album,type Artist} from '../services/catalog'

export const count=(n:number,label='track')=>n+' '+label+(n===1?'':'s')
const runtime=(n:number)=>n>=3600?Math.floor(n/3600)+':'+time(n%3600).padStart(5,'0'):time(n)
function stats(album:Album){
  return [count(album.tracks.length),album.duration?runtime(album.duration):'',
    album.formats.length>1?'Mixed':album.formats[0]].filter(Boolean).join(' · ')
}

type TileProps={title:string,subtitle?:string,summary:string,cover?:Blob,open:()=>void,playlist?:boolean}
export function Tile({title,subtitle,summary,cover,open,playlist}:TileProps){
  return <button className="catalog-card" onClick={open}>
    {playlist?<ListMusic aria-hidden="true"/>:<Cover blob={cover}/>}
    <span><b>{title}</b>{subtitle && <span>{subtitle}</span>}<small>{summary}</small></span>
  </button>
}
export function AlbumTile({album,open}:{album:Album,open:()=>void}){
  return <Tile title={album.title} subtitle={album.artist} summary={stats(album)} cover={album.cover} open={open}/>
}

export function Results<T>({items,render,layout}:{items:T[],render:(item:T)=>ReactNode,layout:string}){
  const [limit,setLimit]=useState(100)
  return <>
    <div className={layout}>{items.slice(0,limit).map(render)}</div>
    {limit<items.length && <button className="catalog-more" onClick={()=>setLimit(limit+100)}>
      Show more ({limit} / {items.length})
    </button>}
  </>
}

type Select=(track:Track,order?:Track[])=>void
export function DetailHeader({album,artist,select,remove,busy}:{album?:Album,artist?:Artist,select:Select,remove?:()=>void,busy?:boolean}){
  const title=album?.title||artist?.name
  function play(mix:boolean){
    if(!album)return
    const order=mix?shuffled(album.tracks):album.tracks
    select(order[0],order)
  }
  return <div className="release-heading">
    <Cover blob={album?album.cover:artist?.albums[0]?.cover}/>
    <div className="release-info">
      <small>{album?'Album':'Artist'}</small>
      <h2>{title}</h2>
      {album?<><p>{album.artist}{album.year?' · '+album.year:''}</p>
        <p>{stats(album)}</p>
        <div className="presets">
          <button className="primary" onClick={()=>play(false)}><Play/>Play album</button>
          <button onClick={()=>play(true)}><Shuffle/>Shuffle album</button>
          {remove && <button className="danger" disabled={busy} onClick={remove}>Delete album</button>}
        </div></>:artist && <p>{count(artist.albums.length,'album')} · {count(artist.tracks.length)}</p>}
    </div>
  </div>
}

type Rows={items:Track[],current?:Track,playing:boolean,grid:boolean,order?:Track[],
  select:Select,actions:(t:Track)=>void}
export function TrackRows({items,current,playing,grid,order,select,actions}:Rows){
  const multi=order?.some(t=>(t.discNumber??1)>1)
  return <Results layout={'tracks'+(grid?' grid':'')+(order?' detail-rows':'')} items={items} render={t=>{
    const selected=current===t
    const duration=t.source?.duration
    const number=(multi?(t.discNumber??1)+'.':'')+(t.trackNumber??'–')
    return <article key={t.id} className={'row '+(selected?'selected':'')}
      onContextMenu={e=>{e.preventDefault();actions(t)}}>
      <button className="track" aria-current={selected?'true':undefined} onClick={()=>select(t,order)}>
        {order?<span className="ordinal">{number}</span>:<Cover thumbnail={!grid} blob={t.cover}/>}
        <span><b>{t.title}</b><small>{t.artist}</small></span>
        {order?<span className="playing-label">{selected&&playing && <AudioLines aria-label="Playing" role="img"/>}</span>:
          <span className="album">{t.album}</span>}
        <small>{format(t)}</small>
        <small>{duration?time(duration):''}</small>
      </button>
      <button aria-label={'Actions for '+t.title} aria-haspopup="dialog" onClick={()=>actions(t)}><Ellipsis/></button>
    </article>
  }}/>
}
