// Accept known container signatures even when the OS supplies no useful MIME type.
export async function audioCandidate(file:File){
  if(file.size<12 || file.size>2*1024**3)return false
  const bytes=new Uint8Array(await file.slice(0,64).arrayBuffer())
  const head=String.fromCharCode(...bytes)
  if(head.startsWith('RIFF') && new DataView(bytes.buffer).getUint32(4,true)+8>file.size)return false
  if(/^(RIFF|RF64|BW64)....WAVE|^FORM....AIF[FC]|^....ftyp|^(ID3|fLaC|OggS|caff|wvpk|MAC |MThd|#!AMR|\.snd)/s.test(head)
    || head.startsWith('\x1aE\xdf\xa3') || bytes[0]===255 && (bytes[1]&224)===224)return true
  return file.type.startsWith('audio/') || /\.(wav|mp3|flac|m4a|ogg|aac|opus|aiff?|wma|webm|alac|ape|wv|caf|amr|ac3)$/i.test(file.name)
}

export async function probeAudio(file:File){
  // Let the browser identify uncommon formats without starting playback.
  const audio=document.createElement('audio')
  const url=URL.createObjectURL(file)
  try{
    return await new Promise<boolean>(resolve=>{
      const timer=setTimeout(()=>resolve(false),5000)
      audio.preload='metadata'
      audio.onloadedmetadata=()=>{clearTimeout(timer);resolve(true)}
      audio.onerror=()=>{clearTimeout(timer);resolve(false)}
      audio.src=url
    })
  }finally{
    audio.removeAttribute('src')
    URL.revokeObjectURL(url)
  }
}

export async function imageValid(blob:Blob){
  if(!blob.size || blob.size>8*1024**2 || !/^image\/(png|jpeg|webp)$/i.test(blob.type))return false
  const url=URL.createObjectURL(blob)
  try{
    const image=new Image()
    image.src=url
    await image.decode()
    return image.naturalWidth*image.naturalHeight<=24_000_000
  }catch{return false}
  finally{URL.revokeObjectURL(url)}
}

export async function textFile(file:File,extensions:RegExp){
  if(!extensions.test(file.name)||!file.size)throw Error('Empty file or unexpected extension')
  const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
  if(text.includes('\0'))throw Error('Binary input is not supported')
  return text
}
