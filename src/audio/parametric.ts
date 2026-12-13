export const types = ['PK','LSC','HSC','LS','HS'] as const
export type Band = {type:typeof types[number], frequency:number, gain:number, q:number, enabled:boolean}
export type Profile = {bands:Band[], preamp:number}
export const neutral = ():Band=>({type:'PK',frequency:1000,gain:0,q:1,enabled:true})
export const maxHz = (rate:number)=>Math.min(20000,rate/2-0.001)
export const minPreamp = -600

// Equalizer APO uses DCX2496 corner frequencies for LS/HS. LSC/HSC already specify centers.
export function center(b:Band) {
  if (b.type!=='LS' && b.type!=='HS') return b.frequency
  const a=10**(b.gain/40)
  const inverseSlope=1+(1/b.q**2-2)/(a+1/a)
  const shift=10**(Math.abs(b.gain)*inverseSlope/80)
  return b.type==='LS'?b.frequency*shift:b.frequency/shift
}
export function issue(b:Band,rate:number) {
  if (!b || !types.includes(b.type) || typeof b.enabled!=='boolean') return 'Invalid filter type or switch'
  if (!Number.isFinite(b.frequency)||b.frequency<20||b.frequency>maxHz(rate)) return 'Frequency outside 20–'+maxHz(rate)+' Hz (Nyquist limit)'
  if (!Number.isFinite(b.gain)||Math.abs(b.gain)>24) return 'Gain outside ±24 dB'
  if (!Number.isFinite(b.q)||b.q<0.1||b.q>20) return 'Q outside 0.1–20'
  if (center(b)<1 || center(b)>=rate/2) return 'Adjusted shelf center outside 1 Hz–Nyquist'
  return ''
}
export function valid(p:Profile,rate:number) {
  return p && Array.isArray(p.bands) && p.bands.length<=20 && p.bands.every(b=>!issue(b,rate)) &&
    Number.isFinite(p.preamp) && p.preamp>=minPreamp && p.preamp<=24
}

// Web Audio's native shelf nodes ignore Q. Use RBJ coefficients for both shelves,
// retaining the native peaking implementation for PK.
export function makeFilter(ctx:BaseAudioContext,b:Band) {
  if (b.type==='PK') {
    const node=ctx.createBiquadFilter()
    node.type='peaking'
    node.frequency.value=b.frequency
    node.Q.value=b.q
    node.gain.value=b.gain
    return node
  }
  const w=2*Math.PI*center(b)/ctx.sampleRate
  const a=10**(b.gain/40), p=a+1, m=a-1
  const sign=b.type.startsWith('L')?1:-1
  const c=sign*Math.cos(w), beta=Math.sqrt(a)*Math.sin(w)/b.q
  return ctx.createIIRFilter(
    [a*(p-m*c+beta),2*sign*a*(m-p*c),a*(p-m*c-beta)],
    [p+m*c+beta,-2*sign*(m+p*c),p+m*c-beta])
}

const num='([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)'
const pre=new RegExp('^Preamp:\\s*'+num+'\\s*dB$','i')
const line=new RegExp('^Filter(?:\\s+\\d+)?:\\s*(ON|OFF)\\s+(\\w+)\\s+(?:'+num+'\\s*dB\\s+)?Fc\\s+'+num+'\\s*Hz\\s+Gain\\s+'+num+'\\s*dB(?:\\s+Q\\s+'+num+')?$','i')
export function parsePreset(text:string,rate:number) {
  const bands:Band[]=[], errors:string[]=[]
  let preamp:number|undefined
  text.split(/\r\n?|\n/).forEach((raw,i)=>{
    const input=raw.split('#')[0].trim()
    if (!input) return
    const fail=(why:string)=>errors.push('Line '+(i+1)+' · '+why+' — '+input.slice(0,110))
    const gain=pre.exec(input)
    if (gain) {
      if (preamp!==undefined) return fail('Repeated preamp')
      preamp=Number(gain[1])
      if (!Number.isFinite(preamp)||preamp<minPreamp||preamp>24) fail('Preamp out of range')
      return
    }
    const match=line.exec(input)
    if (!match) return fail('Unsupported syntax, number or unit')
    const [,flag,code,slope,f,g,q]=match
    const type=code.toUpperCase() as Band['type']
    if (!types.includes(type)) return fail('Unsupported filter '+code)
    if (bands.length>=20) return fail('Maximum 20 filters')
    if (type==='PK' && (!q || slope)) return fail('PK requires Q without shelf slope')
    if (slope && (q || Number(slope)<=0 || Number(slope)>12)) return fail('Use Q or a slope up to 12 dB/oct')
    const a=10**(Number(g)/40)
    // APO shelf slope is expressed in dB/octave. Normalize to S and convert to Q.
    // With neither Q nor slope, APO defaults to S=0.9 and skips corner adjustment.
    const s=slope?Number(slope)/12:0.9
    const normalized=!q && !slope && (type==='LS' || type==='HS') ? type+'C' : type
    const b:Band={type:normalized as Band['type'],frequency:Number(f),gain:Number(g),enabled:flag.toUpperCase()==='ON',
      q:q?Number(q):1/Math.sqrt((a+1/a)*(1/s-1)+2)}
    const problem=issue(b,rate)
    if (problem) return fail(problem)
    bands.push(b)
  })
  if (!bands.length && preamp===undefined && !errors.length) errors.push('Empty preset')
  return {profile:{bands,preamp:preamp??0},errors}
}

export function exportText(p:Profile) {
  return ['Preamp: '+p.preamp+' dB',...p.bands.map((b,i)=>
    'Filter '+(i+1)+': '+(b.enabled?'ON ':'OFF ')+b.type+' Fc '+b.frequency+' Hz Gain '+b.gain+' dB Q '+b.q)].join('\n')
}


