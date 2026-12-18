(async()=>{
const $=s=>document.querySelector(s), query=new URLSearchParams(location.search)
let lang=query.get('lang')
if(!['fr','en','es'].includes(lang)) lang=localStorage.getItem('wigg_lang')||navigator.language.slice(0,2)
if(!['fr','en','es'].includes(lang)) lang='en'
document.documentElement.lang=lang
localStorage.setItem('wigg_lang',lang)
const t=(fr,en,es)=>({fr,en,es})[lang], root='/'+lang+'/'
const panel=$('#panel'), body=$('#content'), directory=$('#directory')
function show(title,html){
 directory.close()
 $('#heading').textContent=title
 body.innerHTML=html
 if(!panel.open) panel.showModal()
 panel.scrollTop=0
}
document.querySelectorAll('dialog').forEach(d=>{
 const close=d.querySelector('.close')
 close.ariaLabel=t('Fermer','Close','Cerrar')
 close.onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d && e.clientX<d.getBoundingClientRect().left)d.close()}
})
$('#lang').value=lang
$('#lang').onchange=e=>{query.set('lang',e.target.value);location.search=query}
$('h1').innerHTML=t('Et si on vivait<br><em>ailleurs ?</em>','What if you lived<br><em>elsewhere?</em>','¿Y si vivieras<br><em>en otro lugar?</em>')
const search=t('Trouver un pays','Find a country','Buscar un país')
$('#find').textContent=search+'　→'
$('#random').textContent='✧　'+t('Au hasard','Surprise me','Al azar')
const dbPath='/data/countries'+(lang==='en'?'':'.'+lang)+'.json'
let db,cities
try{
 const [data,index]=await Promise.all([dbPath,'/atlas/cities.json'].map(async path=>(await fetch(path)).json()))
 db=data; cities=index[lang]
}catch{
 show('Atlas','<a href="">'+t('Chargement impossible. Réessayer','Could not load. Retry','Error de carga. Reintentar')+'</a>')
 return
}
const keys=Object.keys(db).sort((a,b)=>db[a].name.localeCompare(db[b].name,lang))
const picks=['japan','portugal','iceland','indonesia','peru']
let id=keys.includes(query.get('country'))?query.get('country'):picks[0]
const link=(url,label)=>'<a href="'+url+'">'+label+'</a>'
const compare=t('Comparer','Compare','Comparar'), globe=t('Globe 3D','3D globe','Globo 3D'), stories=t('Chroniques','Chronicles','Crónicas')
const photo=k=>'/assets/hero-'+k+'.webp'
const globeURL=()=>root+'globe.html?atlas=1&focus='+id
const compareURL=()=>root+'compare.html?country='+id
function paint(k){
 id=k
 query.set('country',k);query.delete('view')
 history.replaceState(null,'','?'+query)
 $('#sky').style.backgroundImage='url('+photo(k)+')'
 $('#caption').innerHTML='<small>'+t('Destination','Destination','Destino')+'</small><br><button id="place">'+db[k].name+' →</button>'
 $('#place').onclick=detail
 $('#slides').replaceChildren()
 for(const key of picks.includes(k)?picks:[...picks.slice(0,4),k]){
  const b=document.createElement('button')
  b.style.backgroundImage='url('+photo(key)+')'
  b.title=b.ariaLabel=db[key].name
  b.setAttribute('aria-pressed',key===k)
  b.onclick=()=>key===id?detail():paint(key)
  $('#slides').append(b)
 }
 const paths=link(globeURL(),globe)+link(compareURL(),compare)+link(root+'wiggmatch.html','WiggMatch')+'<button class="connect">Connect</button>'+link(root+'indexchronicles.html',stories)
 $('#links').innerHTML=paths
 $('#paths').innerHTML=paths+link('/ggg/index.html','WiggGame')+link(root,t('Accueil classique','Classic home','Inicio clásico'))
 document.querySelectorAll('.connect').forEach(b=>b.onclick=connect)
}
$('#menu').onclick=()=>directory.showModal()
function detail(){
 const fields=db[id].fields
 const metrics=[['avg_salary',t('Salaire moyen','Average salary','Salario medio')],['rent_studio',t('Studio','Studio rent','Alquiler de estudio')],['sun',t('Soleil','Sunshine','Sol')],['crime',t('Criminalité','Crime','Criminalidad')]]
 show(db[id].name,'<div class="row">'+link(globeURL(),globe+' →')+link(compareURL(),compare+' →')+'<button class="primary" id="meet">Connect →</button></div><p>'+db[id].subtitle+'</p>'+
 metrics.filter(([key])=>fields[key]).map(([key,label])=>'<details><summary class="row">'+label+' ⌄ <strong>'+fields[key].value+'</strong></summary><p>'+(fields[key].hint||'—')+'</p></details>').join('')+
 '<p>'+link(dbPath,t('Estimations WiggMap · fichier du','WiggMap estimates · file dated','Estimaciones WiggMap · archivo del')+' 2026-03-17 →')+'</p>'+
 '<div class="row">'+link('/countries/'+id+'-'+lang+'.html',t('Fiche complète','Full guide','Guía completa')+' →')+'</div>'+
 (cities[id]||[]).map(([name,url])=>'<div class="row">'+link(url,name+' →')+'</div>').join(''))
 $('#meet').onclick=connect
}
function find(){
 show(search,'<input type="search" aria-label="'+search+'" placeholder="'+search+'"><div id="results"></div>')
 const input=$('#content input')
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 input.oninput=()=>{
  const results=$('#results')
  results.replaceChildren()
  for(const key of keys){
   const city=(cities[key]||[]).find(([name])=>input.value&&norm(name).includes(norm(input.value)))
   if(!city&&!norm([db[key].name,key,...(db[key].aliases||[])].join(' ')).includes(norm(input.value.trim()))) continue
   const b=document.createElement('button')
   b.className='result';b.textContent=(city?city[0]+' · ':'')+db[key].name
   b.onclick=()=>{paint(key);detail()}
   results.append(b)
  }
  if(!results.children.length) results.textContent=t('Aucun résultat','No results','Sin resultados')
 }
 input.oninput();input.focus()
 input.onkeydown=e=>{if(e.key==='Enter')$('#results button')?.click()}
}
$('#find').onclick=find
$('#random').onclick=()=>{
 const others=keys.filter(k=>k!==id)
 paint(others[Math.floor(Math.random()*others.length)]);detail()
}
const initial=query.get('view')
paint(id)
if(initial==='country')detail()
if(initial==='connect')connect()
function connect(){
 const labels={
  home:t('Je vis en','I live in','Vivo en'),
  target:t('Je vise','Heading to','Destino'),
  city:t('Ville souhaitée','Preferred city','Ciudad de destino'),
  languages:t('Langues · codes séparés par des virgules','Languages · comma-separated codes','Idiomas · códigos separados por comas'),
  job:t('Métier','Occupation','Profesión'),
  offer:t('Je peux aider sur','I can help with','Puedo ayudar con'),
  ask:t('Ma question','My question','Mi pregunta')
 }
 const options=keys.map(k=>'<option value="'+k+'">'+db[k].name+'</option>').join('')
 const scope=t('Pays · visas, fiscalité','Country · visas, taxes','País · visados, impuestos')
 show('WiggMap Connect','<small>WiggSwipe · '+t('Miroir','Mirror','Espejo')+'</small><p>'+
 t('Crée ta carte, puis échange le fichier en privé avec une personne de confiance. Aucun annuaire public. Évite les coordonnées et données sensibles.',
 'Create your card and exchange files privately with someone you trust. No public directory. Leave out contact and sensitive details.',
 'Crea tu tarjeta e intercambia archivos en privado con alguien de confianza. Sin directorio público. Evita datos sensibles y de contacto.')+
 '</p><form id="card"><label>'+labels.home+'<select name="home" required><option value="">—</option>'+options+'</select></label>'+
 '<label>'+labels.target+'<select name="target">'+options+'</select></label>'+
 '<label>'+labels.city+'<input name="city" maxlength="60" placeholder="'+scope+'"></label><p id="topic"></p>'+
 '<label>'+labels.languages+'<input required name="languages" maxlength="60" pattern="[a-zA-Z]{2}( *, *[a-zA-Z]{2})*" placeholder="fr, en, ja"></label>'+
 '<label>'+labels.job+'<input name="job" maxlength="80"></label>'+
 ['offer','ask'].map(k=>'<label>'+labels[k]+'<textarea name="'+k+'" required maxlength="400"></textarea></label>').join('')+
 '<button class="primary">'+t('Télécharger ma carte','Download my card','Descargar mi tarjeta')+'</button></form><hr><label>'+
 t('Comparer avec une carte reçue','Compare with a received card','Comparar con una tarjeta recibida')+'<input id="received" type="file" accept=".json"></label><div aria-live="polite" id="mirror"></div>')
 const form=$('#card'), fields=form.elements, received=$('#received'), result=$('#mirror')
 fields.target.value=id
 function topic(){
  $('#topic').textContent=fields.city.value.trim()?t('Ville · logement, activités','City · housing, activities','Ciudad · vivienda, actividades'):scope
 }
 topic()
 form.oninput=()=>{topic();received.value='';result.replaceChildren()}
 fields.target.onchange=()=>{fields.city.value='';topic();paint(fields.target.value)}
 function read(){
  if(!form.reportValidity())return
  const card=Object.fromEntries(new FormData(form))
  return card
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const file=URL.createObjectURL(new Blob([JSON.stringify(read())],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=file;a.download='wiggmap-connect.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(file),1000)
 }
 received.onchange=async()=>{
  const mine=read(), file=received.files[0]
  if(!mine||!file){received.value='';return}
  try{
   if(file.size>12000)throw Error()
   const other=JSON.parse(await file.text())
   if(file!==received.files[0])return
   if(!Object.keys(labels).every(k=>typeof other[k]==='string'&&other[k].length<=400)
      ||![other.home,other.target].every(k=>keys.includes(k))
      ||!other.offer.trim()||!other.ask.trim())throw Error()
   const codes=s=>s.toLowerCase().split(',').map(x=>x.trim()).filter(x=>/^[a-z]{2}$/.test(x))
   const common=codes(mine.languages).filter(code=>codes(other.languages).includes(code))
   const mirror=mine.home===other.target&&mine.target===other.home&&mine.home!==mine.target
   const sameJob=mine.job.trim()&&mine.job.trim().toLowerCase()===other.job.trim().toLowerCase()
   const article=document.createElement('article')
   article.textContent=[
    mirror?t('Trajets en miroir','Mirror routes','Rutas en espejo'):t('Trajets différents','Different routes','Rutas diferentes'),
    db[other.home].name+' → '+db[other.target].name+' '+other.city,
    t('Langues communes','Shared languages','Idiomas comunes')+' · '+(common.join(', ')||'—'),
    sameJob?t('Même métier déclaré','Same occupation','Misma profesión'):'',
    other.job,labels.offer+' · '+other.offer,labels.ask+' · '+other.ask
   ].filter(Boolean).join('\n\n')
   result.replaceChildren(article)
   article.scrollIntoView({block:'nearest'})
  }catch{result.textContent=t('Carte invalide','Invalid card','Tarjeta no válida')}
 }
}
})()
