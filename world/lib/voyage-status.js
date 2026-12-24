import {t,icon} from './catalog.js'
// Explicit allowlist. No film or playback entry point in a build without cleared media.
export const screenings=[]
export const series=t('Premiers pas','First steps','Primeros pasos')
export const duration=18
export const watch=t('Voir le film','Watch film','Ver el vídeo')+' · '+duration+' s'
export const library=t('Les films','Films','Películas')
export const filmLink=(id='kyoto',title=series)=>screenings.includes(id)
  ? `<button class="film-link" data-nav="voyage" data-id="${id}">${icon('play',16)}${title}</button>` : ''
