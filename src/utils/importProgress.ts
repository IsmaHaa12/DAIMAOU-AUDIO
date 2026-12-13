export type Progress={
  total:number,valid:number,imported:number,duplicates:number,skipped:number,
  file:string,reason:string,cancelled:boolean,session:boolean
}
export const processed=(p:Progress)=>p.imported+p.duplicates+p.skipped
export function initial(total:number):Progress{
  return {total,valid:0,imported:0,duplicates:0,skipped:0,file:'',reason:'',cancelled:false,session:false}
}
