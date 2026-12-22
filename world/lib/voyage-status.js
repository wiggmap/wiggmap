import {t,icon} from './catalog.js'
// Explicit allowlist. No film or playback entry point in a build without cleared media.
export const screenings=[]
export const series=t('Côté fenêtre','Window seat','Junto a la ventana')
export const filmLink=(id='kyoto',title=series)=>screenings.includes(id)
  ? `<button class="film-link" data-nav="voyage" data-id="${id}">${icon('play',16)}${title}</button>` : ''
