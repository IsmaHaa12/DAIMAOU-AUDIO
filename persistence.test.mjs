import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {serve,wav,upload,button,preferTracks} from './release.fixture.mjs'

const server=await serve()
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
try{
  const ctx=await browser.newContext()
  ctx.setDefaultTimeout(8000)
  await preferTracks(ctx)
  const first=await ctx.newPage()
  const other=await ctx.newPage()
  const open=async page=>{
    await page.goto(server.url)
    await button(page,'Library').click()
    await upload(page).waitFor({state:'attached'})
  }
  const add=async(page,name)=>{
    await button(page,'Actions for '+name).click()
    await page.getByLabel('Add '+name+' to playlist').selectOption({label:'Keep'})
    await upload(page).waitFor({state:'attached'})
  }
  const files=['A.wav','B.wav','C.wav'].map((name,i)=>{
    const file=wav(name)
    file.buffer.writeInt16LE(i,44)
    return file
  })
  await open(first)
  await upload(first).setInputFiles(files)
  await button(first,'A.wav').waitFor()
  await first.getByLabel('Playlist name').fill('Keep')
  await button(first,'Create playlist').click()
  await upload(first).waitFor({state:'attached'})
  await add(first,'A.wav')
  await open(other)
  await add(first,'B.wav')
  other.on('dialog',d=>d.accept())
  await button(other,'Actions for A.wav').click()
  await button(other,'Delete').click()
  await other.locator('.library-top h2').filter({hasText:'2'}).waitFor()
  const members=async()=>{
    await open(first)
    await first.getByLabel('Collection').selectOption({label:'Keep'})
    return first.locator('.track b').allTextContents()
  }
  assert.deepEqual(await members(),['B.wav'],'Deletion must preserve additions from another tab')
  await first.getByLabel('Collection').selectOption('')
  await add(first,'C.wav')
  await other.getByLabel('Collection').selectOption({label:'Keep'})
  await button(other,'Actions for B.wav').click()
  await button(other,'Remove').click()
  await upload(other).waitFor({state:'attached'})
  assert.deepEqual(await members(),['C.wav'],'Concurrent playlist edits must preserve unrelated tracks')
  console.log('Two-tab playlist writes and atomic track removal passed')
}finally{await browser.close();server.close()}
