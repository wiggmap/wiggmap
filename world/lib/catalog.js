import {localize} from './language.js'
import {cover} from './edition-leads.js'
import {icons} from './icons.js'
export const $=(selector,node=document)=>node.querySelector(selector)
export const $$=(selector,node=document)=>[...node.querySelectorAll(selector)]
export const store={
  read(key,fallback){
    try{return JSON.parse(localStorage.getItem('wm:world:'+key))??fallback}catch{return fallback}
  },
  write(key,data){
    try{localStorage.setItem('wm:world:'+key,JSON.stringify(data));return true}catch{return false}
  }
}
const defaultLang = store.read('lang',navigator.language.slice(0,2))
export const lang=[new URLSearchParams(location.search).get('lang'),defaultLang,'en'].find(l=>['fr','en','es'].includes(l))
export const t=(fr,en,es)=>({fr,en,es})[lang]
export const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
export const esc=value=>String(value??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[v])
export const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[-’']/g,' ').trim()
export const button=(action,glyph,label,cls='round',extra='')=>`<button class="${cls}" data-action="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${extra}>${icon(glyph)}</button>`
export const fmt=n=>n.toLocaleString(lang)
export const usd=n=>n===null?'—':new Intl.NumberFormat(lang,{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(n)
export const dayKey=()=>new Date().toISOString().slice(0,10)
export const seed=s=>[...s].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261)
export function clock(zone,when=Date.now()){
  return new Intl.DateTimeFormat(lang,{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(when)
}
export const names={
  live:t('Vivre une journée','Spend a day here','Vivir un día'),
  home:t('Explorer','Explore','Explorar'),compare:t('Comparer','Compare','Comparar'),
  connect:'Connect',game:t('Jeux','Play','Juegos'),saved:t('Mon carnet','My journal','Mi cuaderno'),
  country:t('Pays','Country','País'),city:t('Ville','City','Ciudad'),all:t('Tout','All','Todo'),
  find:t('Rechercher un pays, une ville…','Search for a country or city…','Busca un país o una ciudad…'),
  close:t('Fermer','Close','Cerrar'),back:t('Retour','Back','Volver'),
  add:t('Ajouter','Add','Añadir'),remove:t('Retirer','Remove','Quitar'),
  surprise:t('Surprends-moi','Surprise me','Sorpréndeme'),layers:t('Couches','Layers','Capas'),
  salary:t('Salaire de référence','Reported pay','Salario de referencia'),rent:t('Loyer mensuel','Monthly rent','Alquiler mensual'),
  sun:t('Jours de soleil','Sunny days','Días de sol'),crime:t('Criminalité','Crime index','Criminalidad'),
  budget:t('Budget','Budget','Presupuesto'),source:t('Sources et méthode','Sources & method','Fuentes y método'),
  cities:t('Villes','Cities','Ciudades'),guide:t('Guide complet','Full guide','Guía completa'),
  link:t('Copier le lien','Copy link','Copiar enlace'),day:t('Défi du jour','Daily challenge','Reto del día'),
  passport:t('Passeport','Passport','Pasaporte'),search:t('Rechercher','Search','Buscar'),
  globe:t('Globe interactif','Interactive globe','Globo interactivo'),read:t('Lire la chronique','Read the story','Leer la crónica'),
  open:t('Découvrir','Explore','Descubrir'),trip:t('Destinations','Destinations','Destinos')
}
export const db=Object.create(null), byValue=[], places=[], countries=[], cities=[]
export const saved=new Set(Array.isArray(store.read('saved',[]))?store.read('saved',[]):[])
export const source='/data/countries'+(lang==='en'?'':'.'+lang)+'.json'
export async function fetchJSON(url){
  const res=await fetch(url)
  if(!res.ok)throw Error(String(res.status))
  return res.json()
}
let legacy
export async function loadLegacy(){
  if(!legacy)legacy=Promise.all([fetchJSON(source),fetchJSON('./lib/cities-'+lang+'.json')]).then(([national,urban])=>{
    for(const entry of places){
      entry.fields=(urban[entry.id]||national[entry.id]).fields
      localize(lang,entry)
    }
  }).catch(e=>{legacy=null;throw e})
  return legacy
}
export async function load(){
  const [coords,essentials,review]=await Promise.all([fetchJSON('./lib/locations.json'),fetchJSON('./data/places-'+lang+'.json'),fetchJSON('./lib/review.json')])
  for(const [id,geo] of Object.entries(coords)){
    const row=essentials[id]
    const entry=db[id]={...row,...geo,id,review:review[id]||{},photo:row.photo||'/assets/hero-'+id+'.webp',guide:row.guide||'/countries/'+id+'-'+lang+'.html',children:[]}
    const edition=cover(id,lang)
    if(edition)entry.lead=edition.lead
    localize(lang,entry)
    places.push(entry)
    if(geo.parent)cities.push(entry)
    else {countries.push(entry);byValue[geo.value]=entry}
  }
  for(const p of cities)db[p.parent].children.push(p)
  for(const p of places){
    p.search=normalize([p.name,p.id,...(p.aliases||[]),db[p.parent]?.name].join(' '))
  }
  const sort=(a,b)=>a.name.localeCompare(b.name,lang)
  ;[places,countries,cities].forEach(items=>items.sort(sort))
  for(const k of saved)if(!db[k])saved.delete(k)
}
export const parent=p=>db[p.parent]||p
export const kind=p=>p.parent?parent(p).name:names.country
export function field(p,metric){
  const pair={salary:['avg_salary','salary_local'],rent:['rent_studio','studio'],sun:['sun','sun_days'],crime:['crime','safety'],meal:['dish','meal_mid'],coffee:['coffee','coffee']}
  return p.fields?.[pair[metric]?.[p.lead?1:0]||metric]
}
// Parse only unambiguous single monthly USD amounts, never ranges.
export function number(p,metric){
  const text=field(p,metric)?.value
  if(!text||p.review[metric==='salary'?'avg_salary':metric==='rent'?'rent_studio':metric])return null
  if(metric==='meal'&&!p.lead)return /^\$\d+(?:\.\d{1,2})?$/.test(text)?Number(text.slice(1)):null
  if((metric==='sun'||metric==='crime')&&p.lead)return null
  if(metric==='sun'||metric==='crime')return Number(/^~?(\d+)/.exec(text)?.[1])||null
  if(!/^~?\$\d{1,4}(?:[., \u00a0]\d{3})?(?:\/(?:mo|mois|mes))?$/.test(text))return null
  return Number(text.replace(/\D/g,''))
}
export const photo=(p,cls='',hero=false)=>`<img alt="" class="${cls}" src="${esc(p.photo)}" ${hero?'loading="eager" fetchpriority="high"':'loading="lazy"'} decoding="async">`
export const mark=p=>button('save',saved.has(p.id)?'bookmark-check':'bookmark',saved.has(p.id)?t('Retirer du carnet','Remove from journal','Quitar del cuaderno'):t('Garder dans mon carnet','Save to journal','Guardar en mi cuaderno'),'round mark','data-id="'+p.id+'" aria-pressed="'+saved.has(p.id)+'"')
export function tile(p){
  return `<article class="tile">${photo(p)}<button class="tilelink" data-open="${p.id}"><b>${esc(p.name)}</b><span>${icon('map-pin',14)} ${esc(kind(p))}</span></button>${mark(p)}</article>`
}
export const row=p=>`<button class="result" data-open="${p.id}">${photo(p)}<span><b>${esc(p.name)}</b><small>${esc(kind(p))}</small></span>${icon('arrow-up-right',18)}</button>`
export const storiesTitle=t('Les Chroniques','Chronicles','Crónicas')
