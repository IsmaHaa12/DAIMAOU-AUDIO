import {defineConfig} from 'vite'
import {copyFileSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'

export default defineConfig({
  base:'./',
  // Group parser internals into one deferred module to avoid dozens of offline requests.
  build:{rollupOptions:{output:{onlyExplicitManualChunks:true,manualChunks(id){
    if(id.endsWith('/src/services/metadata.ts') || id.includes('commonjsHelpers'))return 'metadata'
    if(/node_modules\/(music-metadata|strtok3|@tokenizer|token-types|@borewit|ieee754|win-guid|debug|ms|media-typer)\//.test(id))return 'metadata'
  }}}},
  plugins:[{
    name:'offline-release',
    apply:'build',
    writeBundle({dir}){
      if(!dir) throw Error('Missing build directory')
      // Ship attribution with the site, outside the critical offline cache.
      const files=readdirSync(dir,{recursive:true,encoding:'utf8',withFileTypes:true})
        .filter(entry=>entry.isFile() && entry.name!=='sw.js')
        .map(entry=>resolve(entry.parentPath,entry.name).slice(resolve(dir).length+1).replaceAll('\\','/')).sort()
      copyFileSync('LICENSE',resolve(dir,'LICENSE.txt'))
      copyFileSync('THIRD_PARTY.md',resolve(dir,'THIRD_PARTY.txt'))
      const worker=resolve(dir,'sw.js')
      const template=readFileSync(worker,'utf8')
      // Include public files and every lazy chunk in the same atomic release.
      const hash=createHash('sha256').update(template)
      for(const path of files)hash.update(path).update(readFileSync(resolve(dir,path)))
      writeFileSync(worker,template.replace('__BUILD__',hash.digest('hex').slice(0,16))
        .replace('/* ASSETS */',JSON.stringify(files).slice(1,-1)))
    }
  }]
})
