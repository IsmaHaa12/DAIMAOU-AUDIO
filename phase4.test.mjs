import {button as findButton} from './release.fixture.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export async function phase4(page) {
  const button=name=>findButton(page,name)
  const field=name=>page.getByLabel(name,{exact:true})
  const waitGraph=()=>page.waitForTimeout(260)
  async function edit(label,value){
    await field(label).fill(String(value))
    await field(label).press('Enter')
  }
  async function preview(text,name='EQ.txt'){
    await field('Import EQ preset').setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from(text)})
    await button('Apply import').waitFor()
  }
  async function download(type){
    const file=page.waitForEvent('download')
    await button('Export '+type).click()
    return readFile(await (await file).path(),'utf8')
  }
  const text=[
    '# AutoEQ sample','Preamp: -5.5 dB',
    'Filter 1: ON PK Fc 1000 Hz Gain 5 dB Q 1.4',
    'Filter 2: ON LS Fc 120 Hz Gain 4 dB Q 0.8',
    'Filter 3: ON HS 12 dB Fc 8000 Hz Gain -3 dB',
    'Filter 4: ON LSC Fc 400 Hz Gain -2 dB Q 1.5',
    'Filter 5: ON HSC Fc 5000 Hz Gain 3 dB Q 2.1',
    'Filter 6: OFF PK Fc 80 Hz Gain 18 dB Q 20'
  ].join('\n')
  await button('Parametric EQ').click()
  await preview(text)
  assert.equal(await page.locator('.filter-row').count(),0)
  await button('Apply import').click()
  await waitGraph()
  assert.equal(await page.locator('.filter-row').count(),6)
  assert.equal(await page.locator('.chart path').count(),5)
  // Evaluate the analog prototype at bilinear-warped frequencies, independently
  // from the digital IIR coefficient builder. Use reciprocal frequency for HS.
  const check=await page.evaluate(()=>{
    const rate=window.contexts[0].sampleRate
    const labels=[...document.querySelectorAll('.chart i b')].map(b=>Number(b.textContent))
    const points=document.querySelector('.chart polyline').points
    const bands=[
      ['peak',1000,5,1.4],['low',120,4,0.8],['high',8000,-3,Math.SQRT1_2],
      ['low',400,-2,1.5],['high',5000,3,2.1]
    ]
    function expected(f){
      let result=-5.5
      bands.forEach(([type,base,gain,q],i)=>{
        const A=10**(gain/40)
        const shift=i===1?1+(1/q**2-2)/(A+1/A):i===2?-1:0
        const fc=base*10**(Math.abs(gain)*shift/80)
        const warp=hz=>Math.tan(Math.PI*hz/rate)
        const t=type==='high'?warp(fc)/warp(f):warp(f)/warp(fc)
        const imag=t*Math.sqrt(A)/q
        const magnitude=type==='peak'?
          Math.hypot(1-t*t,t*A/q)/Math.hypot(1-t*t,t/(A*q)):
          A*Math.hypot(A-t*t,imag)/Math.hypot(1-A*t*t,imag)
        result+=20*Math.log10(magnitude)
      })
      return result
    }
    let error=0
    for (let i=0;i<points.length;i++){
      const {x,y}=points[i]
      const db=labels[0]-(labels[0]-labels.at(-1))*y/100
      error=Math.max(error,Math.abs(db-expected(20*10**(x/100))))
    }
    return {error,count:points.length,measured:window.measureGain().actual,expected:expected(20*10**1.7)}
  })
  console.log('PEQ response',check)
  assert.ok(check.count>=2401 && check.error<0.03 && Math.abs(check.measured-check.expected)<0.15)
  const json=await download('JSON')
  const txt=await download('TXT')
  for (const [raw,name] of [[txt,'export.txt'],[json,'export.json']]){
    await button('Reset all').click()
    await preview(raw,name)
    await button('Apply import').click()
    assert.deepEqual(JSON.parse(await download('JSON')),JSON.parse(json))
  }
  const invalid=['Preamp: NaN dB','Filter 1: ON LP Fc 800 Hz Gain 1 dB Q 1',
    'Filter 2: ON PK Fc 10 kHz Gain 3 dB Q 1','Filter 3: ON PK Fc 21000 Hz Gain 1 dB Q 1',
    'Filter 4: ON LSC Fc 100 Hz Gain 25 dB Q 1','Filter 5: ON PK Fc 200 Hz Gain 0 dB Q 0',
    'Filter 6: ON LS Fc 20000 Hz Gain 24 dB Q 0.7','Unknown: ignore']
  await preview(invalid.join('\n'))
  assert.equal(await page.locator('.preview [role=alert]').count(),invalid.length)
  assert.ok(await button('Apply import').isDisabled())
  await button('Cancel').click()
  assert.equal(await download('JSON'),json)
  await preview('Filter 1: ON LS Fc 120 Hz Gain 6 dB\nFilter 2: ON HS Fc 8000 Hz Gain -6 dB')
  await button('Apply import').click()
  const defaults=JSON.parse(await download('JSON')).bands
  assert.deepEqual(defaults.map(b=>b.type),['LSC','HSC'])
  const a=10**(6/40)
  assert.ok(defaults.every(b=>Math.abs(b.q-1/Math.sqrt((a+1/a)/9+2))<1e-12))
  await preview('Filter 1: ON PK Fc 1000 Hz Gain 4 dB Q 20\nFilter 2: ON PK Fc 1000 Hz Gain 4 dB Q 20')
  await button('Apply import').click()
  await waitGraph()
  await button('Apply Recommended Preamp').click()
  assert.equal(await field('Preamp').inputValue(),'-8')
  const many=Array.from({length:21},(_,i)=>'Filter '+(i+1)+': ON PK Fc 600 Hz Gain 0 dB Q 1')
  await preview(many.join('\n'))
  assert.ok(await button('Apply import').isDisabled())
  await button('Cancel').click()
  await preview(many.slice(0,20).join('\n'))
  await button('Apply import').click()
  assert.ok(await button('Add filter').isDisabled())
  await button('Reset all').click()
  await button('Add filter').click()
  await edit('Gain 1',12)
  await page.locator('.headroom output').getByText('-12 dB',{exact:true}).waitFor()
  await page.locator('.peak[data-clip=true]').waitFor()
  await button('Apply Recommended Preamp').click()
  assert.equal(await field('Preamp').inputValue(),'-12')
  await page.locator('.peak[data-clip=false]').waitFor()
  await button('Enable filter 1').click()
  await waitGraph()
  assert.ok(Math.abs(await page.evaluate(()=>window.measureGain().actual)+12)<0.15)
  await button('Enable filter 1').click()
  await button('EQ ON').click()
  await waitGraph()
  assert.ok(Math.abs(await page.evaluate(()=>window.measureGain().actual)+12)<0.15)
  await button('EQ OFF').click()
  await button('Reset filter 1').click()
  assert.equal(await field('Gain 1').inputValue(),'0')
  await button('Delete filter 1').click()
  await preview(txt)
  await button('Apply import').click()
  await page.locator('.saved summary').click()
  await field('Preset name').fill('Headphones')
  await button('Save preset').click()
  for(const width of [320,360,375,390,414,430,768,1280]){
    await page.setViewportSize({width,height:800})
    assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('.scroll-area'),document.querySelector('.lab')].every(el=>el.scrollWidth<=el.clientWidth+1)), 'PEQ overflow '+width)
  }
  // Diagnostic control: same graph and probe, no UI changes during this window.
  // Do not replace or relax the strict mode-transition assertions below.
  await page.evaluate(()=>window.readProbe('reset'))
  await page.waitForTimeout(1200)
  const idle=await page.evaluate(()=>window.readProbe('stats'))
  console.log('PEQ idle control: blocks, silent blocks, residual and frame diagnostics',idle)
  await page.evaluate(()=>window.readProbe('reset'))
  for(let i=0;i<3;i++){
    await button('Graphic EQ').click()
    await button('Parametric EQ').click()
  }
  await button('Graphic EQ').click()
  await waitGraph()
  assert.deepEqual(await page.evaluate(()=>[window.sources,window.outputs,window.events]),[1,1,[]])
  const stats=await page.evaluate(()=>window.readProbe('stats'))
  console.log('Mode transitions: blocks, silent blocks, max prediction residual',stats)
  assert.equal(stats[3].gaps,0)
  assert.equal(stats[3].sourceQuiet,0)
  assert.ok(stats[3].sourceMax<0.01)
  assert.ok(stats[0]>20 && stats[1]===0 && stats[2]<0.01)
  console.log('PEQ round-trip, invalid imports, headroom, clip, bypass, editing, layout and mode switches passed')
}



