import type {Track} from '../library'

export const normalizeName=(s:string)=>s.trim().normalize('NFC').toLowerCase()
export function albumCredit(t:Track){
  if(!t.album.trim())return t.artist.trim()||t.albumArtist?.trim()||''
  return t.albumArtist?.trim()||(t.compilation?'Various Artists':t.artist.trim())
}
export const albumKey=(t:Track)=>JSON.stringify([
  normalizeName(t.album),normalizeName(albumCredit(t)),t.album.trim()?t.releaseId||null:null
])
