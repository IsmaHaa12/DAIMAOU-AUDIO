import {chromium} from 'playwright-core'
import {serve,button} from './release.fixture.mjs'

// No OS installation or reuse of the user's browser profile.
const server=await serve()
let ctx
try{
  ctx=await chromium.launchPersistentContext('',{
    channel:process.env.BROWSER_CHANNEL||'chrome',headless:true,
    args:['--app='+server.url],ignoreDefaultArgs:['about:blank']
  })
  const page=ctx.pages().find(p=>p.url().startsWith(server.url))??ctx.pages()[0]
  await page.waitForURL(server.url,{timeout:10000})
  await button(page,'Library').click()
  await page.waitForFunction(()=>navigator.serviceWorker.controller)
  console.log('App window',await page.evaluate(()=>({
    standalone:matchMedia('(display-mode: standalone)').matches,
    overflow:document.documentElement.scrollWidth>innerWidth
  })))
}finally{await ctx?.close();server.close()}
