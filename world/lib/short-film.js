import {$,esc,t,icon} from './catalog.js'

// Only list reviewed, first-party 30 s films here. The old video library,
// street simulations and external embeds are intentionally not fallbacks.
const approved=Object.freeze({})
export function filmButton(id){
  if(!Object.hasOwn(approved,id))return ''
  return `<button type="button" class="cta" data-short-film="${id}">${icon('play',18)} ${t('Voir le film','Watch film','Ver el vídeo')} · 30 s</button>`
}
export function showFilm(p,popup){
  if(!p||!Object.hasOwn(approved,p.id))return
  const {file,credit,description}=approved[p.id]
  if(!/^\/world\/media\/films\/[a-z0-9-]+\.mp4$/.test(file))return
  const unavailable=t('Lecture impossible. Ferme cette fenêtre pour retrouver la fiche.','Playback unavailable. Close to return to the guide.','No se puede reproducir. Cierra para volver a la ficha.')
  popup(p.name,`<div class="city-film"><video controls playsinline muted preload="metadata" aria-label="${esc(description)}"></video>
    <p role="status" hidden>${unavailable}</p><small>${esc(credit)}</small></div>`)
  const modal=$('#modal'),video=$('.city-film video',modal)
  const stop=()=>{video.pause(); video.removeAttribute('src');video.load()}
  modal.addEventListener('close',stop,{once:true})
  const fail=()=>{
    if(!video.isConnected||!modal.open)return
    video.hidden=true
    $('.city-film p',modal).hidden=false
  }
  video.addEventListener('error',fail,{once:true})
  video.onloadedmetadata=()=>{if(!Number.isFinite(video.duration)||Math.abs(video.duration-30)>.5){video.pause();fail()}}
  video.src=file
  video.play().catch(()=>{}) // native controls remain available if playback requires a second gesture
}
