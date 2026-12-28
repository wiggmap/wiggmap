import {t,icon,esc,lang} from './catalog.js'

const checked='2026-12-20'
const date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(checked))
const yen=new Intl.NumberFormat(lang,{style:'currency',currency:'JPY',currencyDisplay:'narrowSymbol'})
const ippodo={
  title:t('Un thé à emporter','Tea to go','Un té para llevar'),
  note:t(
    'Le décor est imaginaire. Ces prix viennent de la boutique principale d’Ippodo à Kyoto.',
    'The scene is fictional. These prices come from Ippodo’s main shop in Kyoto.',
    'La escena es ficticia. Estos precios son los de la tienda principal de Ippodo en Kioto.'),
  teas:[['Matcha',972],['Sencha',864],['Hōjicha',756]],
  source:t('Menu d’Ippodo','Ippodo menu','Menú de Ippodo'),
  url:'https://www.ippodo-tea.co.jp/pages/store-kyoto'
}
const murin={
  title:t('Un thé et une douceur','Tea and a sweet','Un té con un dulce'),
  note:t(
    'Le décor est imaginaire. Au café Murin-an à Kyoto, l’entrée du jardin se paie en plus de la formule.',
    'The scene is fictional. At Kyoto’s Murin-an Café, garden admission costs extra.',
    'La escena es ficticia. En el café Murin-an de Kioto, la entrada al jardín se paga aparte.'),
  teas:[['Matcha',1200],['Hōjicha',1200]],
  source:t('Menu de Murin-an','Murin-an menu','Menú de Murin-an'),
  url:'https://murin-an.jp/en/cafe/'
}
const people=n=>n+' '+(n===1?t('personne','person','persona'):t('personnes','people','personas'))

export function tasting(id){
  const menu=['tea','door','curtain'].includes(id)?ippodo:['water','garden'].includes(id)?murin:null
  if(!menu)return ''
  return `<section class="k-taste" aria-label="${esc(menu.title)}">
    <h3>${icon('coffee',19)}${esc(menu.title)}</h3>
    <p>${esc(menu.note)}</p>
    <div class="k-taste-teas" role="group" aria-label="${t('Thé et prix par personne','Tea and price per person','Té y precio por persona')}">
      ${menu.teas.map(([tea,price],i)=>`<button type="button" data-yen="${price}" aria-pressed="${i===0}">
        ${tea}<span>${yen.format(price)}</span></button>`).join('')}
    </div>
    <div class="k-taste-bill">
      <div class="k-taste-guests">
        <button type="button" data-step="-1" aria-disabled="true" aria-label="${t('Retirer une personne','Remove one person','Quitar una persona')}">${icon('minus',17)}</button>
        <span aria-live="polite">${people(1)}</span>
        <button type="button" data-step="1" aria-label="${t('Ajouter une personne','Add one person','Añadir una persona')}">${icon('plus',17)}</button>
      </div>
      <output aria-live="polite" aria-atomic="true">Total <strong>${yen.format(menu.teas[0][1])}</strong></output>
    </div>
    <small><a target="_blank" rel="noopener noreferrer" href="${esc(menu.url)}">${esc(menu.source)} ${icon('external-link',13)}</a>
      <span>${t('Consulté le','Accessed','Consultado el')} <time datetime="${checked}">${date}</time></span></small>
  </section>`
}

export function bindTasting(dialog){
  const panel=dialog.querySelector('.k-taste')
  if(!panel)return
  const teas=panel.querySelectorAll('[data-yen]')
  const [less,more]=panel.querySelectorAll('[data-step]')
  let count=1,selected=teas[0]
  panel.onclick=e=>{
    const choice=e.target.closest('button')
    if(!choice||choice.getAttribute('aria-disabled')==='true')return
    if(choice.hasAttribute('data-yen')){
      selected=choice
      for(const tea of teas)tea.setAttribute('aria-pressed',String(tea===selected))
    }else{
      count=Math.min(4,Math.max(1,count+Number(choice.dataset.step)))
      less.setAttribute('aria-disabled',String(count===1))
      more.setAttribute('aria-disabled',String(count===4))
      panel.querySelector('.k-taste-guests span').textContent=people(count)
    }
    panel.querySelector('output strong').textContent=yen.format(count*Number(selected.dataset.yen))
  }
}
