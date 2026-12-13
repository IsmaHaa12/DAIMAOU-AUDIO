export function download(name:string,content:string){
  const url=URL.createObjectURL(new Blob([content],{type:name.endsWith('.json')?'application/json':'text/plain'}))
  const link=document.createElement('a')
  link.href=url
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
