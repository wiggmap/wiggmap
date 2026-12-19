import {corrections} from './editorial.js'
import {$, $$, names as n, lang, t, icon, esc, button, db, parent, normalize, fetchJSON, mark, store, photo} from './catalog.js'
import {observations,thermal,bindThermal} from './facts.js'

let index,dispose
const title=t('Bibliothèque','Library','Biblioteca')
const topics={all:n.all,city:n.cities,long:t('Enquêtes','Features','Reportajes'),past:t('Archives de 1966','1966 collection','Colección de 1966')}
const warning=t('Texte d’origine. Montants, lois et visas à reconfirmer auprès des autorités.','Original text. Recheck figures, laws and visas with the relevant authorities.','Texto original. Reconfirma cifras, leyes y visados con las autoridades.')
const readOn=t('Reprendre','Continue','Continuar')
const details=t('Les chiffres en contexte','Figures in context','Las cifras en contexto')
export function closeReader(){dispose?.();dispose=undefined}
export async function readView({stage,go,popup,notify},archive=false){
  const key=new URL(location.href).searchParams.get('story')
  const host=document.createElement('div')
  stage.replaceChildren(host)
  host.innerHTML='<div class="loading">WiggMap</div>'
  try{
    index??=await fetchJSON('./library/'+lang+'.json')
    if(!host.isConnected)return
    if(archive||!key)return browse(host)
    const article=Object.hasOwn(index,key)?index[key]:null
    if(!article&&!db[key])return browse(host)
    const p=article?db[article.place||key]:parent(db[key])
    let html,review
    if(article){
      ;[html,review]=await Promise.all([fetchJSON('./library/'+key+'-'+lang+'.json'),corrections(key)])
    }else{
      const data=await fetchJSON('/data/details'+(lang==='en'?'':'-'+lang)+'/'+parent(p).id+'.json')
      html=data.article.split(/\n+/).map(line=>{
        if(!line.trim())return ''
        const h=/^.{0,14}\*\*([^*]+)\*\*\s*$/u.exec(line)
        return h?'<h2>'+esc(h[1])+'</h2>':'<p>'+esc(line).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')+'</p>'
      }).join('')
      const dish=data.goDeeper?.national_dish
      if(dish?.name)html+='<h2>'+esc(dish.name)+'</h2><p>'+esc(dish.note)+'</p>'
    }
    if(!host.isConnected)return
    const caption=article?.title||p.name,minutes=Math.ceil((article?.words||html.split(' ').length)/220)
    const prior=store.read('reading',{})
    const depth=prior?.key===key&&prior?.lang===lang?prior.depth:0
    const book=t('Sommaire','Contents','Índice')
    const lens=t('Repérer dates et montants','Highlight dates and amounts','Resaltar fechas y cifras')
    const next=Object.keys(index).filter(k=>!!index[k].place===!!article?.place)
    const following=next[(next.indexOf(key)+1)%next.length]
    document.title=caption+' · WiggMap'
    host.innerHTML=`<article class="reader">
      <div class="spread wrap reading-head">
        <button class="pill" data-nav="archive">${icon('book-open',17)}${title}</button>
        <div class="flex">${depth>.03&&depth<.98?`<button id="resume-reading" class="chip">${readOn} ${Math.round(depth*100)}%</button>`:''}
        ${button('share','share-2',n.link)}${p?mark(p):''}</div></div>
      <header class="spread portrait-lede">${photo(article||p,'',true)}
        <div><div class="eyebrow">WiggMap · ${article?t('Les Chroniques','Chronicles','Crónicas'):n.guide}</div>
        <h1>${esc(caption)}</h1>
        <div class="wrap"><b>Wigg</b> · ${article?.date||t('Archive','Archive','Archivo')} · ~${minutes} min · ${t('Illustration','Illustration','Ilustración')}</div></div></header>
      <div class="book-grid">
        <aside class="book-side stack"><button class="text accent" id="contents">${icon('list',19)}${book}</button>
          <button class="text" id="magnify" aria-pressed="false">${icon('scan',18)}${lens}</button>
          ${p?`<button class="text" data-open="${p.id}">${icon('earth',17)}${esc(p.name)}</button><button class="text" id="figures">${icon('chart-no-axes-column',17)}${details}</button>
            ${p.zone?`<button class="text" data-live="${p.id}">${icon('sunrise',17)}${n.live}</button>`:''}
            <button class="text" data-nav="compare">${icon('scale',18)}${n.compare}</button><button class="text" data-nav="community">${icon('users-round',17)}Connect</button>`:''}
          <small>${warning}</small>
        </aside>
        <div class="book-flow">${review?.html||''}<section id="chapter">${html}</section>
          ${p?`<section class="surface" id="context"><h2>${details}</h2>${thermal(p)}${observations(p)}</section>`:''}
          <button data-read="${following}" class="next-read">${photo(index[following])}<span>${esc(index[following].title)}</span>${icon('arrow-right')}</button>
        </div>
      </div>
      <progress id="progress" max="1" value="0" aria-label="${readOn}"></progress></article>`
    if(p)bindThermal($('#context'),p)
    const chapter=$('#chapter'),sections=$$('h2,h3',chapter)
    review?.annotate(chapter)
    $('#contents').hidden=!sections.length
    $('#contents').onclick=()=>{
      popup(book,sections.map((el,i)=>`<button class="result" data-chapter="${i}">${esc(el.textContent)}</button>`).join(''))
      $$('[data-chapter]').forEach(b=>b.onclick=()=>{$('#modal').close();sections[b.dataset.chapter].scrollIntoView()})
    }
    if(p)$('#figures').onclick=()=>$('#context').scrollIntoView()
    const walker=document.createTreeWalker(chapter,NodeFilter.SHOW_TEXT)
    const targets=[]
    while(walker.nextNode())if(/(?:19|20)\d\d|[$€¥£]|\d\s*%/.test(walker.currentNode.data))targets.push(walker.currentNode)
    let annotated=false
    $('#magnify').hidden=!targets.length
    $('#magnify').onclick=()=>{
      if(!annotated)for(const text of targets){
        const pieces=text.data.split(/(\b(?:19|20)\d\d\b|[$€¥£]\s*[\d.,]+|[\d.,]+\s*[%€¥£$])/g)
        text.replaceWith(...pieces.map((v,i)=>{if(!(i%2))return v;const tag=document.createElement('mark');tag.textContent=v;return tag}))
      }
      annotated=true
      const on=chapter.classList.toggle('highlight')
      $('#magnify').ariaPressed=String(on)
      if(on)notify(warning)
    }
    const length=()=>Math.max(1,chapter.offsetTop+chapter.offsetHeight-innerHeight)
    if($('#resume-reading'))$('#resume-reading').onclick=()=>window.scrollTo(0,depth*length())
    let timer
    function track(){
      const pos=Math.min(1,Math.max(0,scrollY/length()))
      $('#progress').value=pos
      clearTimeout(timer)
      if(pos>.02)timer=setTimeout(()=>store.write('reading',{key,lang,depth:pos,title:caption}),350)
    }
    addEventListener('scroll',track,{passive:true})
    dispose=()=>{clearTimeout(timer);removeEventListener('scroll',track)}
  }catch{if(host.isConnected)host.innerHTML='<a href="" class="pill">'+t('Réessayer','Retry','Reintentar')+'</a>'}
}
function browse(host){
  let group='all'
  const prior=store.read('reading',{})
  host.innerHTML=`<section class="page-heading spread"><div><div class="eyebrow">WiggMap</div><h1>${title}<em>.</em></h1></div>
     <button class="pill" data-nav="stories">${icon('book-open',17)}${t('Premières lignes','Opening lines','Primeras líneas')}</button></section>
     <div class="stack">${prior?.title&&prior.lang===lang?`<button class="text accent" data-read="${esc(prior.key)}">${readOn} · ${esc(prior.title)}</button>`:''}
     <input type="search" id="library-search" placeholder="${n.search}…" aria-label="${n.search}">
     <div class="spread wrap"><div class="wrap">${Object.entries(topics).map(([v,name])=>`<button class="chip" data-set="${v}">${name}</button>`).join('')}</div>
     <small id="dates" aria-live="polite"></small></div>
     <div class="shelf"></div></div>`
  function render(){
    $$('[data-set]').forEach(el=>el.ariaPressed=String(el.dataset.set===group))
    const q=normalize($('#library-search').value)
    const list=Object.entries(index).filter(([k,a])=>(group==='all'||group===(a.place?'city':k.startsWith('1966')?'past':'long'))&&normalize(a.title+' '+(db[a.place]?.search||'')).includes(q))
    $('#dates').textContent=list.length+' / '+Object.keys(index).length
    $('.shelf').innerHTML=list.map(([k,a])=>`<button data-read="${k}">${photo(a)}<span><small>${Math.ceil(a.words/220)} min</small>${esc(a.title)}</span></button>`).join('')
  }
  $$('[data-set]').forEach(el=>el.onclick=()=>{group=el.dataset.set;render()})
  $('#library-search').oninput=render;render()
}
