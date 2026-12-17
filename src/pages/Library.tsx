import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,LayoutGrid,List,ListPlus,Music2,Trash2} from 'lucide-react'
import {AlbumTile,DetailHeader,Results,Tile,TrackRows,count} from '../components/Catalog'
import {catalog,categories,compare,format,lastCategory,remember,type Category} from '../services/catalog'
import '../styles/catalog.css'
import type {Track} from '../library'
import type {useLibrary} from '../useLibrary'

type Props={
  library:ReturnType<typeof useLibrary>,queue:Track[],listId:string,collection:(id:string)=>void,
  playing:boolean,select:(t:Track,order?:Track[])=>void,current?:Track,active:boolean,upload:()=>void,categoryRequest?:{category:Category,serial:number},onCategory:(category:Category)=>void
}


export function MusicLibrary({active,playing,library,queue,listId,collection,select,current,upload,categoryRequest,onCategory}:Props){
  const {tracks,lists,busy,notice,edit,removeTrack,removeTracks}=library
  const [category,setCategory]=useState(()=>categoryRequest?.category??lastCategory())
  const [grid,setGrid]=useState(category!=='Tracks')
  const [artistId,setArtist]=useState('')
  const [albumId,setAlbum]=useState('')
  const back=useRef<HTMLButtonElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const {albums,artists}=useMemo(()=>catalog(tracks),[tracks])
  const formats=useMemo(()=>[...new Set(tracks.map(format).filter(Boolean))].sort(compare),[tracks])
  const artist=artists.find(a=>a.id===artistId)
  const album=albums.find(a=>a.id===albumId)
  const detail=album||artist
  const showTracks=category==='Tracks'
  const showLists=category==='Playlists'
  const [query,setQuery]=useState('')
  const [name,setName]=useState('')
  const [sort,setSort]=useState('')
  const [filter,setFilter]=useState('')
  const [target,setTarget]=useState<Track>()
  const [selecting,setSelecting]=useState(false)
  const [selectedAlbums,setSelectedAlbums]=useState<string[]>([])
  const selectedTracks=albums.filter(a=>selectedAlbums.includes(a.id)).flatMap(a=>a.tracks)
  function deleteAlbums(items:Track[]){
    const unique=[...new Map(items.map(t=>[t.id,t])).values()]
    if(!busy && unique.length && confirm('Remove '+count(unique.length)+' from your library and all playlists? Original audio files will not be affected.')){
      void removeTracks(unique)
      setSelecting(false)
      setSelectedAlbums([])
    }
  }
  const dialog=useRef<HTMLDialogElement>(null)
  const list=showTracks?lists.find(l=>l.id===listId):undefined
  const needle=query.trim().toLowerCase()
  const matches=(...labels:string[])=>!needle||labels.some(v=>v.toLowerCase().includes(needle))
  const supports=(items:Track[])=>!filter||items.some(t=>format(t)===filter)
  const visible=active&&showTracks?queue.filter(t=>(!filter||format(t)===filter) &&
    matches(t.title,t.artist,t.album,t.file.name)):[]
  if(sort==='duration')visible.sort((a,b)=>(a.source?.duration??Infinity)-(b.source?.duration??Infinity))
  else if(sort==='title'||sort==='artist'||sort==='album')visible.sort((a,b)=>compare(a[sort],b[sort]))
  const releases=category==='Albums'?albums.filter(a=>matches(a.title,a.artist)&&(!filter||a.formats.includes(filter))):[]
  if(sort==='artist')releases.sort((a,b)=>compare(a.artist,b.artist))
  if(sort==='duration')releases.sort((a,b)=>(a.duration??Infinity)-(b.duration??Infinity))
  if(sort==='year')releases.sort((a,b)=>(b.year??0)-(a.year??0))
  const people=category==='Artists'?artists.filter(a=>matches(a.name)&&supports(a.tracks)):[]
  const playlists=showLists?lists.filter(l=>matches(l.name)):[]
  if(sort==='name')playlists.sort((a,b)=>compare(a.name,b.name))
  if(sort==='albums')people.sort((a,b)=>b.albums.length-a.albums.length)
  if(sort==='tracks'){
    releases.sort((a,b)=>b.tracks.length-a.tracks.length)
    people.sort((a,b)=>b.tracks.length-a.tracks.length)
    playlists.sort((a,b)=>b.ids.length-a.ids.length)
  }
  const options=showTracks?['title','artist','album','duration']:showLists?['name','tracks']:
    category==='Artists'?['albums','tracks']:['artist','year','duration','tracks']
  const layout='catalog '+(grid?'tiles':'lines')
  function focus(){
    document.querySelector('.scroll-area')?.scrollTo(0,0)
    requestAnimationFrame(()=>{
      if(heading.current?.closest('[hidden]'))back.current?.focus({preventScroll:true})
      else heading.current?.focus({preventScroll:true})
    })
  }
  function change(next:Category){
    remember(next)
    onCategory(next)
    setCategory(next)
    setSelecting(false)
    setSelectedAlbums([])
    setAlbum('')
    setArtist('')
    setGrid(next!=='Tracks')
    reset()
    setSort('')
  }
  useEffect(()=>{
    if(categoryRequest)change(categoryRequest.category)
  },[categoryRequest])
  function actions(t:Track){setTarget(t);dialog.current?.showModal()}
  function reset(){setQuery('');setFilter('')}
  return <section className={'library category-'+category.toLowerCase()}>
    <div className="panel library-top">
      <header hidden={!!detail}><h2 ref={heading} tabIndex={-1}>{category==='Tracks'?'Songs':category} · {category==='Tracks'?tracks.length:category==='Albums'?albums.length:category==='Artists'?artists.length:lists.length}</h2>
        {!detail && <div className="presets">
          <button aria-label="List view" aria-pressed={!grid} onClick={()=>setGrid(false)}><List/></button>
          <button aria-label="Grid view" aria-pressed={grid} onClick={()=>setGrid(true)}><LayoutGrid/></button>
        </div>}
      </header>
      <div className="categories" role="group" aria-label="Library categories">
        {categories.map(c=><button key={c} aria-pressed={c===category} onClick={()=>change(c)}>{c}</button>)}
      </div>
      {detail?<><div className="library-crumb">
        <button ref={back} onClick={()=>{if(album)setAlbum('');else setArtist('');focus()}}><ArrowLeft/>Back</button>
        <span>{['Music Library',category,artist?.name,album?.title].filter(Boolean).join(' / ')}</span>
      </div>
      <DetailHeader album={album} artist={artist} select={select} busy={busy} remove={album?()=>deleteAlbums(album.tracks):undefined}/>
      </>:<>
      <div className="tools">
        <input type="search" placeholder={showTracks?"Search title, artist or album":"Search "+category.toLowerCase()} aria-label="Search" value={query} onChange={e=>setQuery(e.target.value)}/>
        {!showLists && <select aria-label="Format filter" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="">All formats</option>
          {formats.map(s=><option key={s}>{s}</option>)}
        </select>}
        <select aria-label={"Sort "+category.toLowerCase()} value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="">{showTracks?'Queue order':showLists?'Library order':'Alphabetical'}</option>
          {options.map(k=><option value={k} key={k}>Sort by {k}</option>)}
        </select>
      </div>
      {category==='Albums' && <div className="presets">
        <button aria-pressed={selecting} onClick={()=>{setSelecting(!selecting);setSelectedAlbums([])}}>{selecting?'Cancel selection':'Select albums'}</button>
        {selecting && <button className="danger" disabled={busy||!selectedTracks.length} onClick={()=>deleteAlbums(selectedTracks)}><Trash2/>Delete selected albums ({selectedAlbums.filter(id=>albums.some(a=>a.id===id)).length})</button>}
      </div>}
      {(showTracks||showLists) && <div className="playlists">
        {showTracks && <select aria-label="Collection" value={list?.id??''} onChange={e=>{collection(e.target.value);reset()}}>
          <option value="">All tracks</option>
          {lists.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}
        </select>}
        {list && <button disabled={busy} onClick={()=>{if(confirm('Delete this playlist?'))void edit(list,true)}}>Delete playlist</button>}
        <form onSubmit={e=>{
          e.preventDefault()
          if(!name.trim()||busy)return
          void edit({id:crypto.randomUUID(),name:name.trim(),ids:[]})
          setName('')
        }}>
          <input placeholder="Playlist name" aria-label="Playlist name" value={name} onChange={e=>setName(e.target.value)}/>
          <button disabled={busy||!name.trim()||lists.some(l=>l.name===name.trim())}><ListPlus/>Create playlist</button>
        </form>
      </div>}
      </>}
      <p role="status">{detail && notice.startsWith('Imported ')?'':notice}</p>
    </div>
    {active && <div key={category+artistId+albumId}>
      {artist && !album && <><h3>Albums</h3>
        <Results layout="catalog tiles" items={artist.albums} render={a=>
          <AlbumTile key={a.id} album={a} open={()=>{setAlbum(a.id);focus()}}/>}/>
        <h3>Tracks</h3></>}
      {detail?<TrackRows items={detail.tracks} order={detail.tracks} grid={false} {...{current,playing,select,actions}}/>:
        showTracks?<TrackRows items={visible} {...{current,playing,grid,select,actions}}/>:
        showLists?<Results layout={layout} items={playlists} render={l=>
          <Tile playlist key={l.id} title={l.name} summary={count(l.ids.length)}
            open={()=>{collection(l.id);change('Tracks');focus()}}/>}/>:
        category==='Albums'?<Results layout={layout} items={releases} render={a=>
          selecting?<div key={a.id}>
            <label><input type="checkbox" checked={selectedAlbums.includes(a.id)} onChange={e=>setSelectedAlbums(old=>e.target.checked?[...old,a.id]:old.filter(id=>id!==a.id))}/> Select {a.title} · {a.artist}</label>
            <AlbumTile album={a} open={()=>setSelectedAlbums(old=>old.includes(a.id)?old.filter(id=>id!==a.id):[...old,a.id])}/>
          </div>:<AlbumTile key={a.id} album={a} open={()=>{setAlbum(a.id);focus()}}/>}/>:
        <Results layout={layout} items={people} render={a=>
          <Tile key={a.id} title={a.name} cover={a.albums[0].cover}
            summary={count(a.albums.length,'album')+' / '+count(a.tracks.length)}
            open={()=>{setArtist(a.id);focus()}}/>}/>}
    {!detail && !(visible.length+releases.length+people.length+playlists.length) && <div className="empty"><Music2/><h3>{query||filter?'No matches':showLists?'No playlists yet':list?'Add songs from All tracks.':'Your collection is empty'}</h3>
      <p>{showLists&&!query?'Create a playlist above, then add tracks from the actions menu.':tracks.length?'Choose another collection or change your search.':'Your music stays on this device. Import audio files to build your library.'}</p>
      {(!showLists||query) && <button onClick={query||filter?reset:list?()=>collection(''):upload}>{query||filter?'Clear filters':list?'Show all tracks':'Import audio'}</button>}
    </div>}
    </div>}
    <dialog onClose={()=>setTarget(undefined)} ref={dialog} aria-label="Track actions">
      {target && <>
        <h3>{target.title}</h3>
        <p>{[target.artist,target.album].filter(Boolean).join(' · ')}</p>
        {lists.length>0 && <select aria-label={'Add '+target.title+' to playlist'} disabled={busy} value="" onChange={e=>{
          const add=lists.find(l=>l.id===e.target.value)
          if(add)void edit({...add,ids:[...add.ids,target.id]})
          dialog.current?.close()
        }}><option value="">Add to playlist…</option>
          {lists.map(l=><option key={l.id} value={l.id} disabled={l.ids.includes(target.id)}>{l.name}</option>)}
        </select>}
        <button onClick={()=>dialog.current?.close()}>Close</button>
        <button className="danger" disabled={busy} onClick={()=>{
          if(list)void edit({...list,ids:list.ids.filter(id=>id!==target.id)})
          else if(confirm('Remove '+target.title+' from library and all playlists?'))void removeTrack(target)
          dialog.current?.close()
        }}><Trash2/>{list?'Remove':'Delete'}</button>
      </>}
    </dialog>
  </section>
}
