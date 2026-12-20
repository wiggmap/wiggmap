import {$,$$,icon,esc,db,t,seed,names as n} from './catalog.js'
import {streetSources} from './street-sources.js'
import {boatSources} from './city-editions.js'

// All targets belong to the invented frames. The place clue, which is
// independent of the match, links to the publisher of the underlying fact.
const rolls=[
  ['kyoto','kyoto',['osaka','kyoto','fukuoka'],[
    ['lane',.36,.37,t('La lanterne','The lantern','El farol')],
    ['tea',.63,.81,t('La pâtisserie rose','The pink confection','El dulce rosa')],
    ['market',.16,.65,t('Les radis','The radishes','Los rábanos')],
    ['river',.848,.697,t('L’oiseau','The bird','El ave')],
    ['night',.50,.36,t('Le parapluie','The umbrella','El paraguas')],
    ['home',.365,.708,t('Le livre ouvert','The open book','El libro abierto')]
  ],streetSources.hokan,t('On m’appelle la pagode de Yasaka. Mon temple porte un autre nom, Hōkan-ji. Dans quelle ville suis-je ?',
  'People call me Yasaka Pagoda. My temple has another name, Hōkan-ji. Which city am I in?',
  'Me llaman pagoda de Yasaka. Mi templo tiene otro nombre, Hōkan-ji. ¿En qué ciudad estoy?')],
  ['bangkok','bangkok',['chiang-mai','bangkok','phuket'],[
    ['home',.435,.794,t('Le livre','The book','El libro')],
    ['street',.18,.56,t('Le scooter','The scooter','La moto')],
    ['river',.61,.27,t('Le drapeau','The flag','La bandera')],
    ['night',.325,.34,t('La lumière','The light','La luz')],
    ['market',.09,.582,t('Les œufs','The eggs','Los huevos')]
  ],boatSources.boats,t('Je descends le Chao Phraya. Le bateau file vers Sathorn. Dans quelle ville vais-je accoster ?',
  'I am heading down the Chao Phraya towards Sathorn. Which city will I dock in?',
  'Bajo por el Chao Phraya rumbo a Sathorn. ¿En qué ciudad voy a desembarcar?')],
  ['rio-de-janeiro','rio',['salvador-de-bahia','rio-de-janeiro','florianopolis'],[
    ['beach',.758,.825,t('Le ballon sur le sable','The ball in the sand','La pelota en la arena')],
    ['street',.14,.55,t('Les oranges','The oranges','Las naranjas')],
    ['home',.263,.77,t('La papaye','The papaya','La papaya')],
    ['night',.845,.62,t('Le vélo','The bicycle','La bicicleta')]
  ],streetSources.riofood,t('Le dimanche, des artistes installent leurs œuvres sur la place General Osório, à Ipanema. Dans quelle ville sommes-nous ?',
  'On Sundays, artists bring their work to Praça General Osório in Ipanema. Which city is this?',
  'Los domingos, los artistas exponen en la plaza General Osório, en Ipanema. ¿En qué ciudad estamos?')]
]
const objective=t('Touche ce détail dans la grande image.','Tap this detail in the large picture.','Toca este detalle en la imagen grande.')
const assist=t('Un indice','Hint','Una pista')
const guide=t('Flèches pour viser, entrée pour valider.','Aim with arrow keys, press Enter to select.','Apunta con las flechas y pulsa Intro.')
const generated=t('Illustration IA','AI illustration','Ilustración IA')
const again=t('Une autre pellicule','Another roll','Otro carrete')
const shuffle=(items,key)=>items.slice().sort((a,b)=>seed(key+a)-seed(key+b))
export function frames(key){
  // Rotate between cities across daily editions. Stable across all locales.
  const day=Math.floor(Date.parse(key.slice(0,10))/86400000)
  const slot=key.includes('_')?seed(key):(day-20807)
  return [0,1,2].map((n)=>{
    const [city,prefix,choices,marks,source,riddle]=rolls[((slot+n)%3+3)%3]
    const [file,x,y,label]=marks[key.includes('_')?seed(key+city)%marks.length:((Math.floor((slot+n)/3)%marks.length)+marks.length)%marks.length]
    return {city,src:'media/cinema/'+prefix+'-'+file+'.webp',x,y,label,source,riddle,choices:shuffle(choices,key)}
  })
}

export function framesGame({el,game,api,award,book,restore,save,next}){
  const scenes=frames(game.key)
  let i=Number.isInteger(restore?.stage)&&restore.stage>=0&&restore.stage<=3?restore.stage:0
  let step=['search','city','found'].includes(restore?.step)?restore.step:'search'
  const persist=()=>save({stage:i,step})
  el.innerHTML=`<section class="gf">
    <div class="gf-tape"></div>
    <div class="gf-pair"><div class="gf-shot"></div><div class="gf-side" aria-live="polite"></div></div>
    <div class="gf-tail"><span>${generated} · WiggMap</span><button class="text">${icon('shuffle',16)} ${again}</button></div></section>`
  $('.gf-tail button',el).onclick=next
  const side=$('.gf-side',el),shot=$('.gf-shot',el)
  function show(move=false){
    $('.gf-tape',el).innerHTML=`<span>${game.official?n.day:game.key.slice(0,10)}</span>${scenes.map((s,k)=>`<i class="${k===i?'on':k<i?'past':''}"></i>`).join('')} ${Math.min(i+1,3)} / 3`
    if(i===3){
      el.querySelector('.gf-pair').innerHTML=`<article class="gf-finale"><h1 tabindex="-1">${t('Trois villes <em>dans l’œil.</em>','Three cities <em>in focus.</em>','Tres ciudades <em>en la mirada.</em>')}</h1>
      <div>${scenes.map(s=>`<button data-visit="${s.city}"><img src="${s.src}" alt=""><span>${esc(db[s.city].name)} ${icon('arrow-up-right')}</span></button>`).join('')}</div>
      <p>${t('Ouvre une image pour y vivre une journée.','Open a picture to spend a day there.','Abre una imagen para pasar un día allí.')}</p>
      <button class="pill" data-nav="saved">${icon('ticket-check',18)} ${n.passport}</button></article>`
      $$('[data-visit]',el).forEach(b=>b.onclick=()=>api.go('place',b.dataset.visit,false,{scene:'trial'}))
      if(move)$('h1',el).focus()
      return
    }
    const s=scenes[i],name=esc(db[s.city].name)
    shot.innerHTML=`<img src="${s.src}" alt="${generated}" draggable="false"><i class="gf-aim" hidden></i>`
    const aim=$('i',shot)
    function mark(x,y,kind){
      aim.hidden=false;aim.style.left=x*100+'%';aim.style.top=y*100+'%'
      aim.className='gf-aim '+kind
    }
    if(step==='search'){
      shot.insertAdjacentHTML('beforeend',`<button class="gf-target" aria-label="${objective} ${guide}"></button>`)
      side.innerHTML=`<h1>${t('Où se cache <em>ce détail ?</em>','Can you <em>spot it?</em>','¿Ves <em>este detalle?</em>')}</h1>
        <div class="gf-look"><div class="gf-crop"><img alt="${s.label}" src="${s.src}" style="width:700%;left:${50-s.x*700}%;top:${50-s.y*700}%"></div>
        <div><p id="gf-state">${objective}</p><button class="text" id="gf-help">${icon('lightbulb',17)} ${assist}</button></div></div>`
      const btn=$('button',shot),state=$('#gf-state',el)
      let x=.5,y=.5,hints=0
      const position=()=>[
        t('à gauche','on the left','a la izquierda'),t('au centre','in the middle','en el centro'),t('à droite','on the right','a la derecha')
      ][Math.floor(s.x*3)]
      $('#gf-help',el).onclick=()=>{
        hints++
        state.textContent=s.label+' · '+position()
        if(hints===1)return
        x=s.x;y=s.y;mark(x,y,'hint');btn.focus({preventScroll:true})
      }
      btn.onkeydown=e=>{
        const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
        if(!dir)return
        e.preventDefault()
        x=Math.min(.99,Math.max(.01,x+dir[0]*.03));y=Math.min(.99,Math.max(.01,y+dir[1]*.045))
        mark(x,y,'aiming')
      }
      btn.onclick=e=>{
        const r=btn.getBoundingClientRect()
        if(e.detail){x=(e.clientX-r.left)/r.width;y=(e.clientY-r.top)/r.height}
        if(Math.hypot((x-s.x)*r.width,(y-s.y)*r.height)<=Math.max(28,.087*r.width)){
          step='city';persist();show(true);return
        }
        mark(x,y,'miss')
        state.textContent=(x<s.x-.065?'→ ':x>s.x+.065?'← ':'')+(y<s.y-.08?'↓ ':y>s.y+.08?'↑ ':'')+s.label
        hints++
      }
      if(move)btn.focus({preventScroll:true})
    }else{
      mark(s.x,s.y,'ok')
      if(step==='city'){
        side.innerHTML=`<div class="gf-label">${icon('check',16)} ${s.label}</div><h1 tabindex="-1">${t('Et <em>la ville ?</em>','And <em>the city?</em>','¿Y <em>la ciudad?</em>')}</h1>
        <p>${s.riddle}</p><div class="gf-opt">${s.choices.map(k=>`<button data-frame-city="${k}">${esc(db[k].name)}${icon('arrow-right',16)}</button>`).join('')}</div>`
        $$('[data-frame-city]',el).forEach(btn=>btn.onclick=()=>{
          if(btn.dataset.frameCity!==s.city){
            btn.disabled=true;btn.replaceChild(document.createTextNode(' ×'),btn.lastChild)
            return
          }
          award(db[s.city]);$('#game-book').innerHTML=book()
          step='found';persist();show(true)
        })
      }else{
        side.innerHTML=`<div class="gf-label">${icon('circle-check',17)} ${t('Bien vu !','Spot on!','¡Bien visto!')}</div>
          <h1 tabindex="-1"><em>${name}</em></h1>
          <a class="gf-src" target="_blank" rel="noopener noreferrer" href="${esc(s.source.href)}">${esc(s.source.label)} ↗</a>
          <div class="gf-next"><button id="gf-next" class="cta">${i===2?t('Ma pellicule','My roll','Mi carrete'):t('Ville suivante','Next city','Siguiente ciudad')} ${icon('arrow-right',17)}</button>
          <button class="text" data-read="${s.city}">${icon('book-open',17)} ${n.read}</button>
          <button class="text" id="gf-visit">${icon('navigation',17)} ${n.live}</button></div>`
        $('#gf-next').onclick=()=>{i++;step='search';persist();show(true)}
        $('#gf-visit').onclick=()=>api.go('place',s.city,false,{scene:'trial'})
      }
      if(move)$('h1',side).focus({preventScroll:true})
    }
  }
  show()
}
