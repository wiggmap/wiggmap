import {icons} from './icons.js'
import {isReal,realityURL} from './reality-cities.js'
import {budgets,room,kyotoStops} from './studio-room.js'

const query=new URLSearchParams(location.search)
const lang=['fr','en','es'].includes(query.get('lang'))?query.get('lang'):'fr'
const t=(fr,en,es)=>({fr,en,es})[lang]
const quality=Object.hasOwn(budgets,query.get('quality'))?query.get('quality'):
  navigator.connection?.saveData||navigator.deviceMemory<=2?'low':
    innerWidth<780||navigator.deviceMemory<=4?'medium':'high'
const stationOnly=query.get('mode')==='360'
const $=s=>document.querySelector(s)
const dialog=$('dialog')
let app,city,name,index,mode,set,catalog,indoors=false,initial
const facts=new Map()

function label(el,text){
  el.setAttribute('aria-label',text)
  if(el.tagName==='BUTTON')el.title=text
}
function add(parent,tag,text){
  const child=document.createElement(tag)
  child.textContent=text
  parent.append(child)
  return child
}
function icon(el,key){
  el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>')
}
async function read(path){
  const r=await fetch(path)
  if(!r.ok)throw Error('Missing '+path)
  return r.json()
}
function failed(){
  $('#status').hidden=false
  $('#status').classList.remove('pending')
  $('#status span').hidden=false
  $('#status span').textContent=t('Décor indisponible','Scene unavailable','Escena no disponible')
  $('progress').hidden=true
  $('#status a').hidden=false
  $('#status a').textContent=t('Réessayer','Retry','Reintentar')
}
function focus(on){
  document.body.classList.toggle('focus',on)
  $('#show').hidden=!on
  $('header').inert=$('#controls').inert=on
  $('#scene').focus({preventScroll:true})
}
function open(panel,title){
  app?.reset()
  for(const key of ['cities','journal','preferences'])$('#'+key).hidden=key!==panel
  $('#tour').hidden=panel!=='cities'||city!=='kyoto'
  $('#book').textContent=title
  dialog.showModal()
  dialog.scrollTop=0
}
function action(id,text,fn){
  const b=$('#'+id)
  label(b,text)
  b.onclick=fn
}

document.documentElement.lang=lang
for(const el of document.querySelectorAll('[data-icon]'))icon(el,el.dataset.icon)
$('#home').href='./?lang='+lang
label($('#home'),'WiggMap')
$('#prototype').textContent=t('Prototype · Fiction IA','Prototype · AI fiction','Prototipo · Ficción IA')
$('#status span').textContent=t('Entrée dans le décor…','Entering the set…','Entrando en la escena…')
label($('progress'),t('Chargement','Loading','Cargando'))
label($('#route'),t('Étapes','Stops','Paradas'))
label($('.c-stick'),t('Glisser pour marcher, toucher pour faire demi-tour','Drag to walk, tap to turn around','Arrastra para caminar, toca para dar media vuelta'))
label($('#cities'),t('Villes','Cities','Ciudades'))
action('close',t('Fermer','Close','Cerrar'),()=>dialog.close())
dialog.onclose=()=>app?.wake()
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
}
const hide=t('Masquer les commandes','Hide controls','Ocultar controles')
action('hide',hide,()=>focus(true))
action('show',t('Afficher les commandes','Show controls','Mostrar controles'),()=>focus(false))
$('#focus').append(hide)
$('#focus').onclick=()=>{dialog.close();focus(true)}
action('prev',t('Étape précédente','Previous stop','Parada anterior'),()=>app.go(index-1))
action('next',t('Étape suivante','Next stop','Siguiente parada'),()=>app.go(index+1))

function setupMenu(){
  const cities=t('Changer de ville','Choose a city','Cambiar de ciudad')
  $('#choose span').textContent=name
  $('#tour').textContent=t('La promenade complète à Kyoto','Full Kyoto walk','Paseo completo por Kioto')
  icon($('#tour'),'route')
  updateWalk()
  action('choose',name+' · '+cities,()=>{
    if(!$('#cities').children.length)for(const item of catalog){
      const a=add($('#cities'),'a','')
      const next=new URL(location.href)
      next.searchParams.set('city',item.id)
      next.searchParams.delete('stop')
      next.searchParams.delete('inside')
      a.href=item.id==='kyoto'&&city!=='kyoto'?$('#tour').href:next.href
      const img=add(a,'img','')
      img.alt=''
      img.loading='lazy'
      img.src='media/workshop/'+item.id+'/panorama/cover.webp'
      add(a,'strong',item.cityName[lang])
      add(a,'span',item.id==='kyoto'&&city!=='kyoto'?
        t('La rue et le salon de thé','The lane and tea room','La calle y el salón de té'):item.title[lang])
      if(item.id===city)a.setAttribute('aria-current','page')
    }
    open('cities',cities)
  })
}
function updateWalk(){
  const engine=mode==='360'||stationOnly?'light':'free'
  const street='./?lang='+lang+'&view=place&id=kyoto&scene=street&engine='+engine
  const at=city==='kyoto'&&kyotoStops[index]
  const link=at?street+'&at='+at+'&look='+Math.round(set.route[index].heading*180/Math.PI):street
  $('#tour').href=link
  if(city!=='kyoto'){
    const full=$('#cities a[href*="id=kyoto"]')
    if(full)full.href=link
  }
  if($('#walk'))$('#walk').href=link
}

function setupPreferences(){
  const title=t('Réglages et langue','Settings and language','Ajustes e idioma')
  action('settings',title,()=>open('preferences',title))
  $('#language span').textContent=t('Langue','Language','Idioma')
  $('#lang').value=lang
  $('#resolution span').textContent=t('Qualité 3D','3D quality','Calidad 3D')
  for(const [id,title] of [
    ['high',t('Haute','High','Alta')],
    ['medium',t('Équilibrée','Balanced','Equilibrada')],
    ['low',t('Économie','Economy','Ahorro')]
  ])add($('#quality'),'option',title).value=id
  $('#quality').value=quality
  $('#engine span').textContent=t('Exploration','Exploration','Exploración')
  add($('#display'),'option',t('Marche 3D','3D walk','Paseo 3D')).value='3d'
  add($('#display'),'option','360°').value='360'
  $('#display').value=stationOnly?'360':'3d'
  $('#motion span').textContent=t('Scène animée','Scene motion','Escena animada')
  $('#animate').onchange=e=>app.motion(e.target.checked)
  $('#apply').textContent=t('Recharger à cette étape','Reload at this stop','Recargar en esta parada')
  function refresh(){
    $('#resolution').hidden=$('#display').value==='360'
    $('#apply').hidden=$('#lang').value===lang&&$('#quality').value===quality&&
      $('#display').value===(mode==='360'?'360':'3d')
  }
  for(const el of document.querySelectorAll('select'))el.onchange=refresh
  refresh()
  $('#apply').onclick=()=>{
    const next=new URL(location.href)
    next.search=new URLSearchParams({city,lang:$('#lang').value,quality:$('#quality').value,stop:index})
    if(indoors)next.searchParams.set('inside','1')
    if($('#display').value==='360')next.searchParams.set('mode','360')
    location.assign(next.href)
  }
  for(const [id,title] of [
    ['sound',t('Ambiance sonore créée','Designed soundscape','Ambiente sonoro creado')],
    ['light',t('Heure bleue simulée','Simulated blue hour','Hora azul simulada')]
  ]){
    const button=$('#'+id)
    button.setAttribute('aria-pressed','false')
    action(id,title,async()=>{
      const next=button.getAttribute('aria-pressed')!=='true'
      if(id==='light'){
        app.light(next)
        button.setAttribute('aria-pressed',String(next))
      }else{
        button.disabled=true
        const active=await app.audio(next)
        button.setAttribute('aria-pressed',String(active))
        button.disabled=false
      }
    })
  }
}

function updateStory(){
  const story=facts.get(indoors?'room':index)
  $('#story').hidden=!story
  if(story)$('#story span').textContent=story.querySelector('h3').textContent
}
async function setupJournal(){
  const book=t('Carnet','Field notes','Cuaderno')
  $('#notes span').textContent=book
  function journal(){
    const current=facts.get(indoors?'room':index)
    if(current)$('#facts').prepend(current)
    open('journal',book+' · '+name)
  }
  action('notes',book,journal)
  $('#notes').disabled=false
  $('#story').onclick=journal
  $('#notice').textContent=set.notice[lang]
  const tools=[
    ['place','map-pin',t('Découvrir ','Explore ','Descubrir ')+name],
    ['compare','scale',t('Comparer mon budget','Compare my budget','Comparar mi presupuesto')],
    ['community','messages-square',t('Entraide locale','Local help','Ayuda local')]
  ]
  if(city==='kyoto'){
    $('#walk').textContent=t('Continuer à pied dans Kyoto','Keep walking in Kyoto','Seguir el paseo por Kioto')
    icon($('#walk'),'route')
    updateWalk()
  }
  else $('#walk').remove()
  if(isReal(city)){
    const real=add($('#links'),'a','Reality · '+t('Photos de rue','Street photography','Fotos de calle'))
    real.href=realityURL(city,lang)
    icon(real,'images')
  }
  for(const [view,glyph,title] of tools){
    const a=add($('#links'),'a',title)
    a.href='./?lang='+lang+'&view='+view+'&id='+city
    icon(a,glyph)
    icon(a,'arrow-up-right')
    a.append(a.firstChild)
  }
  const stories=await read('references/local-life.json')
  for(const {title,text,source,stop,indoor=false} of stories[city]){
    if(indoor&&!set.store)continue
    const article=add($('#facts'),'article','')
    const p=set.route[stop]
    if(p){
      facts.set(indoor?'room':stop,article)
      const b=add(article,'button',indoor?set.store.name[lang]:p.label[lang])
      icon(b,'map-pin')
      b.onclick=()=>{dialog.close();app.go(stop,indoor)}
    }
    add(article,'h3',title[lang])
    add(article,'p',text[lang])
    const link=add(article,'a',source.name+' ↗')
    const sourceURL=new URL(source.url)
    if(sourceURL.protocol==='https:'){
      link.href=sourceURL.href
      link.target='_blank'
      link.rel='noopener noreferrer'
    }
    const date=new Date(source.consulted+'T12:00Z').toLocaleDateString(lang,{dateStyle:'medium',timeZone:'UTC'})
    add(article,'footer',source.scope[lang]+' · '+t('Consulté le ','Accessed ','Consultado el ')+date)
  }
  updateStory()
}
function update(i,inside=false){
  index=i
  indoors=inside
  if(city==='kyoto')updateWalk()
  const buttons=$('#route').children
  for(const b of buttons)b.removeAttribute('aria-current')
  buttons[i].setAttribute('aria-current','step')
  $('#prev').disabled=i===0
  $('#next').disabled=i===buttons.length-1
  $('#count').textContent=String(i+1).padStart(2,'0')+' / '+String(buttons.length).padStart(2,'0')
  $('#label').textContent=inside?t('À l’intérieur','Inside','En el interior'):set.route[i].label[lang]
  $('h1').textContent=(inside?set.store.name:set.title)[lang]
  if(set.store){
    $('#enter span').textContent=inside?t('Sortir','Step outside','Salir'):t('Entrer','Step inside','Entrar')
    label($('#enter'),$('#enter span').textContent+' · '+set.store.name[lang])
    $('#enter').classList.toggle('leaving',inside)
  }
  updateStory()
}
// A single projected sign rather than an overlay of permanent controls.
// When the door is just out of frame it docks along the corresponding edge.
const portal=$('#enter')
let stamp=''
function sign(view,inside,travelling){
  const w=innerWidth,h=innerHeight
  const compact=h<490
  const nearby=view.distance<11||inside
  const x=inside?w-87:Math.min(w-84,Math.max(84,view.x))
  const y=inside?Math.max(101,h*.32):Math.min(h*(compact?.51:.57),Math.max(compact?85:121,view.y))
  const key=[nearby,inside,travelling,Math.round(x),Math.round(y),view.x<76,view.x>w-76].join(',')
  if(key===stamp)return
  stamp=key
  portal.hidden=!nearby||travelling
  if(portal.hidden)return
  portal.style.left=Math.round(x)+'px'
  portal.style.top=Math.round(y)+'px'
  portal.classList.toggle('before',!inside&&view.x<76)
  portal.classList.toggle('ahead',!inside&&view.x>=76&&view.x<=w-76)
}
function changed(next,ambience,animated,motion){
  mode=next
  const pano=mode==='360',live=mode==='3d'
  $('#status').hidden=mode!=='loading'
  $('#status').classList.add('pending')
  $('#status span').hidden=true
  $('#controls').hidden=false
  $('#hide').hidden=false
  $('#settings').disabled=false
  $('#motion').hidden=$('#sound').hidden=!animated
  $('#light').hidden=!ambience
  if(pano){
    $('#display').value='360'
    $('#display').onchange()
  }
  $('#animate').checked=motion
  $('.c-stick').hidden=!live
  const drag=t('Glisse pour regarder','Drag to look around','Arrastra para mirar')
  const move=matchMedia('(pointer:coarse)').matches?t('Joystick pour marcher','Joystick to walk','Palanca para andar'):
    t('Flèches pour marcher et tourner','Arrow keys to walk and turn','Flechas para andar y girar')
  const steps=t('Étapes avec ‹ ›','Use ‹ › for stops','Paradas con ‹ ›')
  $('#hint').textContent=(live?drag:'360° · '+drag)+(innerWidth<=760?' · ':'\n')+(live?move:steps)
  $('#mode').textContent=pano?
    (stationOnly?'':t('3D indisponible. ','3D unavailable. ','3D no disponible. '))+
    t('Panoramas à 360° aux étapes du parcours.','360° panoramas at each stop.','Panoramas de 360° en cada parada.'):
    t('La marche utilise les limites du décor imaginé.','Walking stays within the imagined set.','El paseo se limita al escenario imaginado.')
  $('#help').textContent=drag+'. '+(live?move:steps)+'. '+t('Touche la scène pour masquer ou retrouver les commandes.','Tap the scene to hide or show controls.','Toca la escena para ocultar o mostrar los controles.')
  if(set.store)$('#help').textContent+=' '+t('Le losange repère la boutique. Appuie sur E pour entrer ou sortir.','The diamond marks the shop. Press E to enter or exit.','El rombo indica la tienda. Pulsa E para entrar o salir.')
  if(live)$('#help').textContent+=' '+t('Touche le centre du joystick ou appuie sur R pour faire demi-tour.','Tap the centre of the joystick or press R to turn around.','Toca el centro de la palanca o pulsa R para dar media vuelta.')
  if(animated)$('#help').textContent+=' '+t('P suspend ou relance les animations.','Press P to pause or resume motion.','Pulsa P para pausar o reanudar las animaciones.')
  updateWalk()
}

async function start(){
  catalog=await read('media/workshop/index.json')
  const item=catalog.find(c=>c.id===query.get('city'))||catalog[0]
  city=item.id
  name=item.cityName[lang]
  document.documentElement.dataset.quality=quality
  document.title=name+' · WiggMap Studio'
  setupMenu()
  setupPreferences()
  set=await read('media/workshop/'+city+'/set.json')
  $('h1').textContent=set.title[lang]
  label($('#scene'),set.title[lang])
  for(const [i,p] of set.route.entries()){
    const b=add($('#route'),'button','')
    label(b,p.label[lang])
    b.onclick=()=>app.go(i)
  }
  setupJournal().catch(()=>add($('#facts'),'p',t('Sources indisponibles','Sources unavailable','Fuentes no disponibles')))
  const indoorStart=!!set.store&&query.get('inside')==='1'
  initial=indoorStart?set.store.stop:Object.hasOwn(set.route,query.get('stop'))&&Number.isInteger(+query.get('stop'))?+query.get('stop'):0
  if(set.store){
    $('#route').children[set.store.stop].classList.add('shop')
    portal.onclick=()=>app.door()
  }
  app=room({set,quality,initial,indoorStart,stationOnly,update,changed,focus,failed,sign})
}
start().catch(failed)
