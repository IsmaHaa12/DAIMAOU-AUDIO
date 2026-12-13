export function LocalFile({label,accept,read,disabled}:{disabled?:boolean,label:string,accept:string,read:(file:File)=>void}){
  return <label className="file-picker">{label}
    <input disabled={disabled} type="file" aria-label={label} accept={accept} onChange={e=>{
      const file=e.target.files?.[0]
      if(file) read(file)
      e.target.value=''
    }}/>
  </label>
}


