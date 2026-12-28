// Cities with a playable day. Add one line here and one script file.
import {t} from './catalog.js'
export const scripts={
  bangkok:()=>import('./living-bangkok.js'),
  kyoto:()=>import('./living-kyoto.js'),
  'rio-de-janeiro':()=>import('./living-rio.js')
}
export const covers={bangkok:'bangkok-night',kyoto:'kyoto-night','rio-de-janeiro':'rio-night'}
export const hasLiving=id=>Object.hasOwn(scripts,id)
export const livingLabel=t('Vivre un mardi ici','Live a Tuesday here','Vivir un martes aquí')
