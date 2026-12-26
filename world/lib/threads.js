// The links between pages. In a chronicle, the first mention of a place opens
// that place. On a place, the chronicles that speak of it are one tap away.
import {t,lang,esc,db,places,parent,photo,fetchJSON,icon} from './catalog.js'
import {hasScene,picture} from './scenes.js'

// Names that are also everyday words, or two different places.
const unsure=new Set({en:['nice','georgia'],es:['nice','grenada','georgia'],fr:['georgia']}[lang])
// French and Spanish typography: no line may start with ":" or cut "1 800".
export function tidy(node){
  const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
  while(walker.nextNode()){
    const n=walker.currentNode,s=n.data.replace(/(\d) (?=\d{3}(?!\d))/g,'$1\u202f').replace(/(\d) (?=[%€¥])/g,'$1\u00a0').replace(/ (?=[:;?!»](?:\s|$))/g,'\u00a0').replace(/« /g,'«\u00a0')
    if(s!==n.data)n.data=s
  }
}
let finder,byName
function names(){
  if(finder)return finder
  byName=new Map()
  for(const p of places)if(p.name.length>3&&!unsure.has(p.id)&&!byName.has(p.name))byName.set(p.name,p.id)
  const list=[...byName.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
  return finder=new RegExp('(?<![\\p{L}\\p{N}-])('+list.join('|')+')(?![\\p{L}\\p{N}-])','gu')
}
// Turns the first mention of each place into a door. `seen` may be shared by
// several blocks of the same page. Returns the places met, in order.
export function weave(node,own=[],seen=new Set(own)){
  const re=names(),met=[],walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),texts=[]
  while(walker.nextNode())if(!walker.currentNode.parentElement.closest('a,button,summary,h1,h2,h3,h4,select,label'))texts.push(walker.currentNode)
  for(let text of texts){
    re.lastIndex=0
    let m
    while(m=re.exec(text.data)){
      const id=byName.get(m[1])
      if(seen.has(id))continue
      seen.add(id);met.push(id)
      const rest=text.splitText(m.index);text=rest.splitText(m[1].length)
      const door=document.createElement('button')
      door.className='to-place';door.dataset.open=id;door.textContent=rest.data
      rest.replaceWith(door);re.lastIndex=0
    }
  }
  return met
}
let index,shelf
export const about=async id=>{
  index??=fetchJSON('./data/threads.json');shelf??=fetchJSON('./library/'+lang+'.json')
  const [rows,books]=await Promise.all([index,shelf])
  return (rows[id]||[]).filter(k=>books[k]).map(k=>({key:k,...books[k]}))
}
export const book=async key=>{shelf??=fetchJSON('./library/'+lang+'.json');const b=(await shelf)[key];return b&&{key,...b}}
const minutes=b=>t(`${Math.ceil(b.words/220)} min de lecture`,`${Math.ceil(b.words/220)} min read`,`${Math.ceil(b.words/220)} min de lectura`)
// A shelf never shows the same picture twice: a chronicle about a whole country
// borrows the picture of one of its cities.
const chosen={'1966-japon':'kyoto'}
export const cover=(b,used=new Set())=>{
  const land=/hero-([a-z-]+)\.webp/.exec(b.photo||'')?.[1],towns=(db[land]?.children||[]).filter(x=>hasScene(x.id)).map(x=>x.id)
  const id=[b.place,chosen[b.key],...(hasScene(land)?[land]:[]),...towns].find(x=>x&&hasScene(x)&&!used.has(x))
  if(id)used.add(id)
  const any=id||(hasScene(land)?land:towns[0])
  return any?picture(any):b.photo
}
export const shelve=(list,taken=[],big=false)=>{const used=new Set(taken);return list.map((b,i)=>bookCard(b,big&&!i,used)).join('')}
export const bookCard=(b,big=false,used)=>`<button class="tr-book${big?' big':''}" data-read="${esc(b.key)}"><img src="${esc(cover(b,used))}" alt="" loading="lazy" decoding="async"><span><b>${esc(b.title)}</b><small>${minutes(b)}</small></span></button>`
export const placeCard=(p,line='')=>`<button class="tr-place" data-open="${p.id}"><img src="${esc(hasScene(p.id)?picture(p.id):p.photo)}" alt="" loading="lazy" decoding="async"><span><b>${esc(p.name)}</b>${line||(p.parent?esc(parent(p).name):'')}</span></button>`
export const allBooks=`<button class="text" data-nav="stories">${t('Toutes les chroniques','All chronicles','Todas las crónicas')} ${icon('arrow-right',17)}</button>`
