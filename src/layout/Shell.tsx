import {useState,type ReactNode} from 'react'
import {PanelLeftClose,PanelLeftOpen,Disc3,Library,AudioLines,LayoutGrid,SlidersVertical,ChartNoAxesCombined,Ear,HardDrive,Music2,Disc,Users,ListMusic} from 'lucide-react'

import type {Category} from '../services/catalog'

export const pages=[
  ['overview','Home','Home','概要',LayoutGrid],
  ['now','Now Playing','Player','再生中',Disc3],
  ['library','Music Library','Library','音楽庫',Library],
  ['lab','Audio Laboratory','EQ','音響調整',SlidersVertical],
  ['analyzer','Live Analyzer','Scope','波形解析',ChartNoAxesCombined],
  ['iem','IEM Profiles','IEM','機器管理',Ear]
] as const
export type Page=typeof pages[number][0]
export type Navigate=(id:Page)=>void
type Props={page:Page,navigate:Navigate,children:ReactNode,player:ReactNode,
  playing:boolean,busy:boolean,session:boolean,upload:ReactNode,immersive?:boolean,libraryCategory:Category,openCategory:(category:Category)=>void}

export function Shell({page,navigate,children,player,playing,busy,session,upload,immersive,libraryCategory,openCategory}:Props){
  const [collapsed,setCollapsed]=useState(false)
  const [,title,,jp]=pages.find(p=>p[0]===page)!
  return <main className={'view-'+page+(collapsed?' folded':'')+(immersive?' immersive':'')}>
    <nav aria-label="Workspace">
      <div className="brand"><Mark/><strong>DAIMAOU<i>//</i>AUDIO</strong></div>
      {['Workspace','Audio Engine'].map((group,i)=><div className="nav-group" key={group}>
        <small>{group}</small>
        {pages.slice(i*3,i*3+3).map(([id,label,short,,Icon])=>
          <button key={id} title={label} aria-label={id==='overview'?'Overview / Home':label.includes(short)?label:label+' / '+short}
            aria-current={page===id?'page':undefined} onClick={()=>navigate(id)}>
            <Icon/><span>{label}</span><b>{short}</b>
          </button>)}
        {i===0 && <div className="library-shortcuts"><small>Library</small>{([
          ['Tracks','Songs',Music2],['Albums','Albums',Disc],['Artists','Artists',Users],['Playlists','Playlists',ListMusic]
        ] as const).map(([category,label,Icon])=><button key={category} title={label} aria-label={'Browse '+label} aria-current={page==='library'&&libraryCategory===category?'page':undefined} onClick={()=>openCategory(category)}><Icon/><span>{label}</span></button>)}</div>}
      </div>)}
      <div className="rail-end">
        <small>OBSIDIAN II / V1.0.0-RC.3</small>
        <button onClick={()=>setCollapsed(!collapsed)} aria-expanded={!collapsed}
          title={collapsed?'Expand sidebar':'Collapse sidebar'} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'}>
          {collapsed?<PanelLeftOpen/>:<PanelLeftClose/>}<span>Collapse sidebar</span>
        </button>
      </div>
    </nav>
    <div className="scroll-area" tabIndex={-1}>
      <header className="mast">
        <div className="brand"><Mark/><strong>DAIMAOU<i>//</i>AUDIO</strong></div>
        <span className="breadcrumb"><AudioLines/> OBSIDIAN II <i>/</i> {title}</span>
        <span className="storage"><HardDrive/>{session?'Session only':busy?'Working…':'Local storage'}</span>
        {upload}
      </header>
      <div className="workspace">
        <header className="page-title"><h1 tabIndex={-1}>{title}</h1><span lang="ja">{jp}</span>
          <small className={playing?'live':''}>{playing?'● Playing':'○ Standby'}</small>
        </header>
        {children}
      </div>
    </div>
    {player}
  </main>
}

function Mark(){
  return <svg className="mark" viewBox="0 0 36 36" aria-hidden="true">
    <path fill="currentColor" d="M0 13 6 8v20l-6-5zm10-7 6-5v34l-6-5zm10-5 6 5v24l-6 5zm10 7 6 5v10l-6 5z"/>
    <path fill="var(--bg)" d="M0 26 36 9v3L0 29z"/>
  </svg>
}

