// Local illustrations and astronomical estimates stay separate from the
// publishers' webcams. The modal never fetches a provider's player or image.
import {$,esc,icon,lang,t,clock} from './catalog.js'
import {localMinute,sunlight} from './rhythm.js'

const checked='2026-12-20'
const archive=t('Archives','Archive','Archivo')
const weather=t('Météo','Weather','Tiempo')
const transit=t('Transports','Transit','Transporte')
const now=t('Heure locale','Local time','Hora local')
const illustration=t('Illustration WiggMap','WiggMap illustration','Ilustración WiggMap')
const notLive=t('Image fixe','Still image','Imagen fija')
const east=t('Prochain lever','Next sunrise','Próximo amanecer')
const west=t('Prochain coucher','Next sunset','Próximo atardecer')
const schedule=t('Ajouter au calendrier','Add to calendar','Añadir al calendario')
const home=t('Chez toi','Your time','Tu hora')
const newTab=t('Nouvel onglet','New tab','Nueva pestaña')
const photo=t('Photos','Photos','Fotos')
const docs={
  kyoto:{
    image:'kyoto',
    provider:'Kyoto Travel',
    title:t('Les rues de Gion et Kiyomizu','Gion and Kiyomizu streets','Las calles de Gion y Kiyomizu'),
    text:t('Sur la carte de Kyoto, choisis Gion / Kiyomizu. Les couleurs indiquent une prévision d’affluence. Seuls certains lieux proposent une caméra.',
      'Choose Gion / Kiyomizu on Kyoto’s map. The colours show predicted crowds. Only selected places have cameras.',
      'Elige Gion / Kiyomizu en el mapa de Kioto. Los colores indican la afluencia prevista. Solo algunos lugares tienen cámara.'),
    button:t('Ouvrir la carte des caméras','Open camera map','Abrir mapa de cámaras'),
    href:'https://global.kyoto.travel/en/comfort/',
    links:[
      ['cloud-sun',weather,t('Prévisions pour la préfecture','Prefecture forecast','Previsión de la prefectura'),'JMA','https://www.jma.go.jp/bosai/forecast/#lang=en&area_type=offices&area_code=260000'],
      ['train-front',transit,t('Bus et métro de Kyoto','Kyoto buses and subway','Autobuses y metro de Kioto'),'Kyoto City','https://www2.city.kyoto.lg.jp/kotsu/webguide/en/'],
      ['images',photo,t('L’ancienne capitale','The ancient capital','La antigua capital'),'UNESCO','https://whc.unesco.org/en/list/688/gallery/'],
      ['book-open',archive,t('Les monuments de Kyoto','Kyoto’s monuments','Los monumentos de Kioto'),'UNESCO','https://whc.unesco.org/'+lang+'/list/688/']
    ]
  },
  'rio-de-janeiro':{
    image:'rio',
    provider:'EarthCam',
    title:t('Plage de Copacabana','Copacabana Beach','Playa de Copacabana'),
    text:t('Au sud de Copacabana, la caméra donne sur le front de mer. Pour retrouver Ipanema, ouvre l’album photo de Riotur ci-dessous.',
      'The camera looks over the waterfront at the south end of Copacabana. For Ipanema, open Riotur’s photo album below.',
      'La cámara muestra el paseo marítimo al sur de Copacabana. Para ver Ipanema, abre el álbum de fotos de Riotur más abajo.'),
    button:t('Ouvrir la caméra','Open camera','Abrir cámara'),
    href:'https://www.earthcam.com/world/brazil/riodejaneiro/',
    links:[
      ['cloud-sun',weather,t('Prévisions et radar de pluie','Forecast and rain radar','Previsión y radar de lluvia'),'COR-Rio','https://cor.rio/previsao-do-tempo/'],
      ['train-front',transit,t('Réseau et trajets','Network and journeys','Red y trayectos'),'MetrôRio','https://www.metrorio.com.br/'],
      ['images',photo,t('Ipanema en images','Ipanema in photographs','Ipanema en imágenes'),'Riotur · Flickr','https://www.flickr.com/photos/riotur/albums/72157632922584936'],
      ['book-open',archive,t('Entre la montagne et la mer','Between mountains and sea','Entre la montaña y el mar'),'UNESCO','https://whc.unesco.org/'+lang+'/list/1100/']
    ]
  }
}
const localDate=(millis,zone)=>new Intl.DateTimeFormat(lang,{timeZone:zone,weekday:'short',day:'numeric',month:'short'}).format(millis)
const localStamp=(millis,zone)=>localDate(millis,zone)+' · '+clock(zone,millis)
const instant=millis=>new Date(millis).toISOString().replace(/[-:]|\.\d{3}/g,'')

// For these two cities the local civil date selects the corresponding solar
// events. Select tomorrow's event if today's has already passed.
export function nextLight(p,kind,ms){
  const n=Math.floor(localMinute(Math.floor(ms/60000),p.zone)/1440)
  const today=sunlight(n,p)[kind]*60000
  return today>ms?today:sunlight(n+1,p)[kind]*60000
}

function saveLight(p,source,kind,ms){
  // The event contains a source-page URL, never a streaming URL, an
  // invitation, an alarm, a name or the user's local time zone.
  const text=(kind==='rise'?t('Lever estimé','Estimated sunrise','Amanecer estimado'):t('Coucher estimé','Estimated sunset','Atardecer estimado'))+' · '+p.name
  const lines=[
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WiggMap//City Window//EN',
    'BEGIN:VEVENT','UID:'+p.id+'-'+kind+'-'+ms+'@wiggmap.com',
    'DTSTAMP:'+instant(Date.now()),'DTSTART:'+instant(ms),
    'DTEND:'+instant(ms+15*60000),'CLASS:PRIVATE','TRANSP:TRANSPARENT',
    'SUMMARY:'+text.replace(/[\\,;]/g,'\\$&').replace(/[\r\n]/g,' '),
    'URL:'+source.href,'END:VEVENT','END:VCALENDAR',''
  ]
  const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}))
  const link=document.createElement('a')
  link.download='WiggMap-'+p.id+'-'+kind+'.ics'
  link.href=url
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),15000)
}

function sources(info){
  const out=`target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"`
  return `<section class="cw-sources">
    <div class="cw-label">${icon('radio-tower',17)} ${info.provider} · ${t('Caméras externes','External cameras','Cámaras externas')}</div>
    <h3>${info.title}</h3>
    <p>${info.text}</p>
    <a class="cw-main" href="${info.href}" ${out}>${info.button} ${icon('arrow-up-right',19)}</a>
    <div class="cw-index">${info.links.map(([symbol,type,title,credit,url])=>`
      <a href="${esc(url)}" ${out}>
        ${icon(symbol,20)}<span><small>${type} · ${credit}</small>${title}</span>${icon('arrow-up-right',16)}
      </a>`).join('')}</div>
    <small class="cw-note">${newTab} · ${t('Les diffuseurs peuvent interrompre ou différer les images. Liens vérifiés le','Feeds can be delayed or offline. Links checked on','Las imágenes pueden interrumpirse o llegar con retraso. Enlaces revisados el')} ${new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(checked+'T00:00:00Z'))}.</small>
  </section>`
}

export function cityWindow(p,popup){
  if(!p||!Object.hasOwn(docs,p.id))return false
  const info=docs[p.id]
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
  const title=t('Fenêtre sur ','A window on ','Una ventana a ')+p.name
  const estimate=t('Estimation solaire · sans relief ni météo','Solar estimate · terrain and weather excluded','Estimación solar · sin relieve ni clima')
  const description=t('15 min · sans alarme','15 min · no alarm','15 min · sin alarma')
  const change=t('Lever ou coucher du soleil','Sunrise or sunset','Amanecer o atardecer')
  popup(title,`<div class="city-window" data-window-city="${info.image}">
      <div class="cw-picture">
        <img src="./media/life-${info.image}.webp" alt="" decoding="async">
        <div class="cw-clock">
          <small>${now} · <span data-cw-date></span></small>
          <time data-cw-time></time>
        </div>
        <small>${illustration} · ${notLive}</small>
      </div>
      ${sources(info)}
      <div class="cw-light">
        <div class="cw-options" role="group" aria-label="${change}">
          <button data-cw-choice="rise">${icon('sunrise',20)}${east}</button>
          <button data-cw-choice="set">${icon('sunset',20)}${west}</button>
        </div>
        <div class="cw-event" aria-live="polite">
          <div><span>${esc(p.name)}</span><time data-cw-day></time></div>
          <div><span>${home}</span><time data-cw-home></time></div>
        </div>
        <small class="cw-note">${estimate}</small>
        <button id="cw-calendar" title="${description}">${icon('calendar-days',17)} ${schedule} · 15 min (.ics)</button>
      </div>
  </div>`)
  const el=$('.city-window')
  let timer,kind=nextLight(p,'rise',Date.now())<nextLight(p,'set',Date.now())?'rise':'set'
  const host=el.closest('dialog')
  const pickers=el.querySelectorAll('[data-cw-choice]')
  function refresh(){
    clearTimeout(timer)
    if(!el.isConnected||host&&!host.open){close();return}
    const now=Date.now(),when=nextLight(p,kind,now)
    $('[data-cw-date]',el).textContent=localDate(now,p.zone)
    for(const [field,ms,label] of [['time',now,clock(p.zone,now)],['day',when,localStamp(when,p.zone)],['home',when,localStamp(when,zone)]]){
      const stamp=$('[data-cw-'+field+']',el)
      if(stamp.textContent!==label)stamp.textContent=label
      stamp.dateTime=new Date(ms).toISOString()
    }
    for(const b of pickers)b.ariaPressed=String(b.dataset.cwChoice===kind)
    timer=setTimeout(refresh,60020-now%60000)
  }
  for(const b of pickers)b.onclick=()=>{kind=b.dataset.cwChoice;refresh()}
  $('#cw-calendar',el).onclick=()=>saveLight(p,info,kind,nextLight(p,kind,Date.now()))
  function close(){
    clearTimeout(timer)
    document.removeEventListener('visibilitychange',refresh)
    host?.removeEventListener('close',close)
  }
  host?.addEventListener('close',close)
  document.addEventListener('visibilitychange',refresh)
  refresh()
  return true
}
