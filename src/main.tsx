import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css'
import './styles/mobile.css'
import './styles/playing.css'
createRoot(document.getElementById('root')!).render(<App />);
const previewHost = /^(deploy-preview-\\d+|[^.]+)--daimaou-audio-ihaa\\.netlify\\.app$/.test(location.hostname)
if(import.meta.env.PROD && 'serviceWorker' in navigator && !previewHost){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
      .catch(error=>console.warn('Offline cache unavailable',error))
  })
}
