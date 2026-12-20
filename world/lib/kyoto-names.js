import {t,store,icon} from './catalog.js'
import {byId,points} from './kyoto-plan.js'

export const areas={
  street:t('Rue des lanternes','Lantern Street','Calle de los faroles'),
  tea:t('Le salon de thé','The tea room','La casa de té'),
  shop:t('Les céramiques','The pottery shop','La tienda de cerámica'),
  water:t('Le long du canal','Along the canal','Junto al canal'),
  garden:t('Le jardin de mousse','The moss garden','El jardín de musgo'),
  tower:t('Face à la pagode','Facing the pagoda','Frente a la pagoda'),
  gate:t('La porte du sud','South gate','La puerta sur'),
  cedar:t('Le chemin du bois','The woodland path','El camino del bosque'),
  cross:t('La croisée','The crossing','El cruce'),
  curtain:t('Devant le salon','The tea house door','Ante la casa de té'),
  door:t('Sous le rideau','Under the curtain','Bajo la cortina'),
  sill:t('Sur le seuil','On the threshold','En el umbral'),
  kiln:t('Les vitrines','The shopfronts','Los escaparates'),
  bank:t('La passerelle','The footbridge','La pasarela'),
  bridge:t('En amont','Upstream','Río arriba'),
  lane:t('La traverse','The side street','La callejuela'),
  alley:t('Ruelle du nord','North lane','Callejón norte'),
  south:t('Allée du soir','Evening walk','Paseo de la tarde')
}
export const name=p=>areas[p.id]||areas[p.area==='street'&&p.x?(p.z===0?'lane':p.z<0?'alley':'south'):p.area]
export const number=p=>String(points.indexOf(p)+1).padStart(2,'0')
export const kept=()=>{
  const keys=store.read('passage',[])
  return Array.isArray(keys)?[...new Set(keys.filter(id=>typeof id==='string'&&byId[id]))]:[]
}
export function souvenir(){
  const marks=kept()
  if(!marks.length)return ''
  return `<h3>Kyoto · ${t('Ma promenade','My walk','Mi paseo')}</h3>
   <div class="wrap">${marks.map(id=>`<button class="chip" data-street="kyoto" data-stop="${id}">${icon('map-pin',16)}${number(byId[id])} · ${name(byId[id])}</button>`).join('')}</div>`
}
