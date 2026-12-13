// Original fallback sleeve. Fixed paths keep artwork independent of the audio signal.
export function Artwork(){
  return <svg className="art sleeve" viewBox="0 0 500 500" aria-hidden="true">
    <rect width="500" height="500" fill="#201934"/>
    {Array.from({length:68},(_,i)=><circle key={i} cx={(i*197)%500} cy={(i*i*43)%270} fill="#d9ceff" r={i%4===0?1.4:.6}/>)}
    <circle cx="280" cy="202" r="146" fill="#b69af9"/>
    <g fill="none" stroke="#9379cc" opacity=".55">
      {[156,167,189].map(r=><circle key={r} cx="280" cy="202" r={r}/>)}
      <path d="M0 111H500M280 0V500M32 0V500M468 0V500"/>
    </g>
    <path fill="#514074" d="M0 208 70 184 119 208 145 198 238 255 325 211 351 217 421 177 500 205V500H0Z"/>
    <path fill="#7961ae" d="M0 274 88 250 152 230 209 188 248 150 268 153 279 149 345 213 386 236 500 271V500H0Z"/>
    <path fill="#ede9fe" d="m170 217 41-32 37-35 20 3 11-4 55 54-39-25 17 26-30-28 9 22-22-30-9 38-7-27-33 33 13-27-50 51 26-37z"/>
    <path fill="#3c2d63" d="M0 286 98 263 166 245 231 197 185 246 246 209 215 258 252 225 271 169 345 222 429 267 500 269V500H0Z"/>
    <path fill="#251b3d" d="M0 238 24 231 92 263 198 277 284 280 387 248 438 231 500 218V500H0Z"/>
    <path fill="#121020" d="M0 220 94 284 213 303 328 293 420 258 500 249V500H0Z"/>
    <path fill="#705594" d="M88 301H420L257 330 472 398 408 500H0V424L203 362 104 336 258 318Z"/>
    {Array.from({length:50},(_,i)=><path key={i} stroke={i%3?'#201935':'#b195ee'} strokeWidth={1+i/31}
      d={'M'+(202+(i*73)%108)+' '+(303+i*4)+'h'+(8+(i*49)%104)}/>)}
    <path fill="#100e1b" d="M0 304 163 352 132 368 279 386 102 414 330 468 160 500H0ZM500 282 298 347 396 361 346 374 500 403ZM500 383 308 424 378 447 262 500H500Z"/>
    <g fill="#0b0913">
      {Array.from({length:39},(_,i)=><path key={i} transform={'translate('+(i%2?i*4:500-i*4)+' '+(340+i*3)+') scale('+(0.4+i%6/6)+')'} d="M0-126 -10-74 -5-77 -16-37 -9-40 -23 0H23L9-40 16-37 5-77 10-74Z"/>)}
      <path d="M79 218Q145 231 211 218L203 231H87ZM90 233H200V239H90ZM107 239H118L114 344H99ZM172 239H183L191 344H176ZM92 253H198V261H92ZM141 238H149V257H141Z"/>
    </g>
    <g fill="#ede9fe" fontFamily="monospace" fontSize="11" letterSpacing="2">
      <text x="28" y="35">DAIMAOU // 音</text><text x="390" y="35">静 寂</text>
      <text x="28" y="476">OBSIDIAN</text>
    </g>
  </svg>
}
