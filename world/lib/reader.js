import {lenses,focusName,readingFiles,guideSources,marker,bindLens,bindReview,navigatorBar} from './reading.js'
import {corrections,editArchive} from './editorial.js'
import {weave,about,shelve,placeCard,cover,tidy} from './threads.js'
import {hasScene,picture} from './scenes.js'
import {supported,walk} from './street-entry.js'
import {prepareEditions,editionHTML,bindEdition,sourceDate} from './city-editions.js'
import {$, $$, storiesTitle, names as n, lang, t, icon, esc, button, db, parent, normalize, fetchJSON, mark, store, dayKey, seed} from './catalog.js'
import {observations,thermal,bindThermal} from './facts.js'

let index,dispose
const title=storiesTitle
const topics={all:n.all,city:n.cities,long:t('Enquêtes','Features','Reportajes'),past:t('Histoire','History','Historia'),future:t('Prospective','Future','Futuro')}
const warning=t('Texte d’archive. Les montants, lois et visas restent à confirmer auprès des autorités.','Archive text. Confirm amounts, laws and visa rules with the authorities.','Texto de archivo. Reconfirma cifras, leyes y visados con las autoridades.')
const readOn=t('Reprendre','Continue','Continuar')
const details=t('Les chiffres en contexte','Figures in context','Las cifras en contexto')
export function closeReader(){dispose?.();dispose=undefined}
export async function readView({stage,go,popup},archive=false){
  const key=new URL(location.href).searchParams.get('story')
  const host=document.createElement('div')
  stage.replaceChildren(host)
  host.innerHTML='<div class="loading">WiggMap</div>'
  try{
    const [library,[archiveReading,sources]]=await Promise.all([index||fetchJSON('./library/'+lang+'.json'),readingFiles()])
    const current=prepareEditions(library,archiveReading,sources)
    index=current.library
    const reading=current.reading
    if(!host.isConnected)return
    if(archive||!key)return browse(host,reading,go)
    const article=Object.hasOwn(index,key)?index[key]:null
    if(!article&&!db[key])return browse(host,reading,go)
    const p=article?db[article.place||key]:parent(db[key])
    const edition=editionHTML(key)
    let html,review
    if(article){
      ;[html,review]=await Promise.all([edition||fetchJSON('./library/'+key+'-'+lang+'.json'),corrections(key)])
      if(!edition)html=editArchive(key,html)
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
    const next=Object.keys(index).filter(k=>!!index[k].place===!!article?.place)
    const related=p?parent(p).children.filter(k=>k.id!==key&&index[k.id]):[]
    const following=related[0]?.id||next[(next.indexOf(key)+1)%next.length]
    // A story about 1966 is read as a story. The others say what to check, after the text.
    const tale=/^(1966|2056)-/.test(key),first=review?.html||'',notes=`<div id="reading-review"></div>${edition?first:''}${p?guideSources(parent(p),sources):''}`
    const imageLabel=edition?t('Illustration générée','Generated illustration','Ilustración generada'):t('Illustration','Illustration','Ilustración')
    document.title=caption+' · WiggMap'
    host.innerHTML=`<article class="reader${edition?' dispatch':''}">
      <div class="spread wrap reading-head">
        <button class="pill" data-nav="stories">${icon('book-open',17)}${title}</button>
        <div class="flex">${depth>.03&&depth<.98?`<button id="resume-reading" class="chip">${readOn} ${Math.round(depth*100)}%</button>`:''}
        ${button('share','share-2',n.link)}${p?mark(p):''}</div></div>
      <header class="spread portrait-lede"><img src="${esc(article?cover({key,...article}):hasScene(key)?picture(key):p.photo)}" alt="" fetchpriority="high">
        <div><h1>${esc(caption)}</h1>
        <p class="rd-by">${article?.date?new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(article.date)):t('Archive','Archive','Archivo')}, ${minutes} ${t('min de lecture','min read','min de lectura')}. ${imageLabel}</p></div></header>
      <div class="book-grid">
        <aside class="book-side stack"><button class="text accent" id="contents">${icon('list',19)}${book}</button>
          <button class="text" id="magnify" aria-pressed="false">${icon('scan',18)}${focusName}</button>
          ${p?`<button class="text" data-open="${p.id}">${icon('earth',17)}${esc(p.name)}</button><button class="text" id="figures">${icon('chart-no-axes-column',17)}${details}</button>
            ${p.zone?`<button class="text" data-live="${p.id}">${icon('sunrise',17)}${n.live}</button>`:''}
            <button class="text" data-nav="compare">${icon('scale',18)}${n.compare}</button><button class="text" data-nav="community">${icon('users-round',17)}Connect</button>`:''}

        </aside>
        <div class="book-flow">
          ${tale?'':`<div class="origin-note">${icon('info',17)}<small>${edition?sourceDate:warning}</small></div>`}
          ${edition?'':first}
          ${navigatorBar()}<section id="chapter">${html}</section>
          ${notes}
          ${p?`<section class="surface" id="context"><h2>${details}</h2>${thermal(p)}${observations(p,true)}</section>`:''}
          <section class="rd-places" hidden><h2>${t('Entre dans les lieux de cette chronique','Step into the places in this chronicle','Entra en los lugares de esta crónica')}</h2><div class="tr-places"></div></section>
          <section class="rd-more" hidden><h2>${t('Sur le même chemin','Along the same road','Por el mismo camino')}</h2><div class="tr-books"></div></section>
          <button data-read="${following}" class="next-read"><img src="${esc(cover({key:following,...index[following]}))}" alt="" loading="lazy" decoding="async"><span>${esc(index[following].title)}</span>${icon('arrow-right')}</button>
        </div>
      </div>
      <progress id="progress" max="1" value="0" aria-label="${readOn}"></progress></article>`
    if(edition){
      const actions=document.createElement('nav')
      actions.className='dispatch-actions'
      actions.ariaLabel=t('Prolonger le récit','Explore further','Seguir explorando')
      const side=$('.book-side',host)
      for(const b of $$('[data-open],[data-nav],[data-live]',side))actions.append(b)
      $('#chapter',host).after(actions)
    }
    if(p)bindThermal($('#context'),p)
    if(supported(p)){
      const street=document.createElement('button')
      street.className='text accent'
      street.id='reader-walk'
      street.innerHTML=icon('map-pin',17)+t('Entrer dans','Step into','Entrar en')+' '+esc(p.name)+' ↗'
      street.onclick=()=>walk(go,p)
      $('.book-side').prepend(street)
    }
    const chapter=$('#chapter'),sections=$$('h2,h3',chapter)
    const paid=$$('a[rel~="sponsored"]',chapter)
    if(paid.length){
      const label=t('Lien affilié','Affiliate link','Enlace de afiliado')
      const disclosure=t('WiggMap peut toucher une commission via les liens affiliés. Vérifie les prix, la couverture et les conditions actuelles sur le site du prestataire.',
        'WiggMap may earn a commission through affiliate links. Check current prices, coverage and terms with the provider.',
        'WiggMap puede recibir una comisión por los enlaces de afiliado. Consulta los precios, la cobertura y las condiciones vigentes con el proveedor.')
      const note=document.createElement('small')
      note.className='partner-disclosure'
      note.textContent=disclosure
      chapter.before(note)
      for(const a of paid){
        a.setAttribute('aria-label',a.textContent.trim()+' · '+label)
        a.dataset.paid=label
      }
    }
    $('#contents').hidden=!sections.length
    $('#contents').onclick=()=>{
      popup(book,sections.map((el,i)=>`<button class="result" data-chapter="${i}">${esc(el.textContent)}</button>`).join(''))
      $$('[data-chapter]').forEach(b=>b.onclick=()=>{$('#modal').close();sections[b.dataset.chapter].scrollIntoView()})
    }
    if(p)$('#figures').onclick=()=>$('#context').scrollIntoView()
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
    if(edition)bindEdition(chapter)
    if(!tale&&(!edition||key==='kyoto'))bindReview({chapter,key,place:p?parent(p):null,patterns:reading.patterns,sources,popup,title:caption,date:article?.date})
    review?.annotate(chapter)
    // Every place named in the text is a door. The main ones wait at the end.
    tidy(chapter)
    const met=weave(chapter,p?[p.id]:[])
    const main=[...(p?[p,...(p.parent?[parent(p)]:[])]:[]),...met.map(id=>db[id])].filter((x,i,a)=>x&&a.indexOf(x)===i).slice(0,p?6:8)
    if(main.length){const box=$('.rd-places',host);$('.tr-places',box).innerHTML=main.map(x=>placeCard(x)).join('');box.hidden=false}
    const theme=main[p?.parent?1:0]
    if(theme)about(theme.id).then(list=>{
      const box=$('.rd-more',host),rows=list.filter(b=>b.key!==key).slice(0,3)
      if(box&&rows.length){$('.tr-books',box).innerHTML=shelve(rows);box.hidden=false}
    }).catch(()=>{})
    bindLens(chapter,reading.patterns)
    dispose=()=>{clearTimeout(timer);removeEventListener('scroll',track)}
  }catch(e){console.error(e);if(host.isConnected)host.innerHTML='<a href="" class="pill">'+t('Réessayer','Retry','Reintentar')+'</a>'}
}
function browse(host,reading,go){
  let group='all'
  const prior=store.read('reading',{})
  const labels=Object.keys(reading.patterns)
  const category=(k,a)=>a.place?'city':k.startsWith('1966-')?'past':k.startsWith('2056-')?'future':'long'
  const books=Object.entries(index)
  const day=seed(dayKey())
  const tip=t('Choisis un thème pour ouvrir chaque récit au premier passage correspondant.','Choose a topic to open each story at the first matching passage.','Elige un tema para abrir el relato en el primer pasaje relacionado.')
  const placeholder=t('Titre ou ville…','Title or city…','Título o ciudad…')
  const noHits=t('Aucun texte pour cette recherche.','No stories found.','No hay textos para esta búsqueda.')
  const clear=t('Effacer les filtres','Clear filters','Quitar filtros')
  document.title=title+' · WiggMap'
  host.innerHTML=`<section class="page-heading spread"><div><h1>${title}</h1><p>${t('105 récits et guides, écrits pour WiggMap. Chacun ouvre sur les lieux qu’il raconte.','105 stories and guides, written for WiggMap. Each one opens onto the places it describes.','105 relatos y guías, escritos para WiggMap. Cada uno abre los lugares que cuenta.').replace('105',books.length)}</p></div></section>
     <div class="library-tools">
     ${prior?.title&&prior.lang===lang&&prior.depth<.98&&(index[prior.key]||db[prior.key])?`<button class="text accent continue-book" data-read="${esc(prior.key)}">${readOn} · ${esc(index[prior.key]?.title||prior.title)}</button>`:''}
     <div class="library-controls"><input type="search" id="library-search" placeholder="${placeholder}" aria-label="${placeholder}">
     <select id="book-topic" aria-label="${focusName}" aria-describedby="topic-tip"><option value="">${focusName}</option>${labels.map(k=>`<option value="${k}">${lenses[k]}</option>`).join('')}</select></div>
     <small id="topic-tip">${tip}</small>
     <div class="spread wrap"><div class="wrap">${Object.entries(topics).map(([v,name])=>`<button class="chip" data-set="${v}">${name}</button>`).join('')}</div>
     <small id="dates" aria-live="polite"></small></div>
     </div><section class="shelf" aria-label="${title}"></section>`
  const picker=$('#book-topic'),input=$('#library-search')
  function render(){
    $$('[data-set]').forEach(el=>el.ariaPressed=String(el.dataset.set===group))
    const q=normalize(input.value),topic=picker.value,at=labels.indexOf(topic)
    const list=books.filter(([k,a])=>(group==='all'||group===category(k,a))&&
      (!topic||reading.hits[k]?.[at])&&normalize([a.title,a.lead,db[a.place]?.search].join(' ')).includes(q))
    if(topic)list.sort(([a],[b])=>reading.hits[b][at]-reading.hits[a][at])
    else if(!q&&list.length>1){
      // Rotate the cover each day, keeping the remaining index in its original order.
      const options=list.filter(([key,item])=>group!=='all'||item.place)
      const cover=options[day%options.length]
      if(cover)list.unshift(...list.splice(list.indexOf(cover),1))
    }
    $('#dates').textContent=list.length+' / '+books.length
    $('.shelf').innerHTML=list.map(([k,a],i)=>{
      const tag=topic?lenses[topic]+' · '+reading.hits[k][at]+' '+t('mentions','mentions','menciones'):marker(k,a)
      return `<button data-read="${k}"><img src="${esc(cover({key:k,...a}))}" alt="" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async"><span><small>${tag}</small>${esc(a.title)}<small>${a.date||'—'} · ${Math.ceil(a.words/220)} min ${icon('arrow-up-right',16)}</small></span></button>`
    }).join('')||`<div class="empty-shelf"><p>${noHits}</p><button class="pill" id="reset-books">${clear}</button></div>`
    if(!list.length)$('#reset-books').onclick=()=>{picker.value='';input.value='';group='all';render();input.focus()}
    if(topic)$$('.shelf [data-read]').forEach(b=>b.onclick=e=>{
      e.stopPropagation()
      go('reader','',false,{story:b.dataset.read,topic})
    })
  }
  $$('[data-set]').forEach(el=>el.onclick=()=>{group=el.dataset.set;render()})
  input.oninput=picker.onchange=render
  render()
}
