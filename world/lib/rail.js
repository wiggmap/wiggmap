// One long page, one small menu that follows. It marks the section on screen.
import {$$,t} from './catalog.js'
export function rail(root,after){
  const parts=$$('[data-rail]',root),nav=document.createElement('nav')
  nav.className='rail';nav.setAttribute('aria-label',t('Dans cette page','On this page','En esta página'))
  nav.innerHTML='<div>'+parts.map((n,i)=>`<button data-to="${i}">${n.dataset.rail}</button>`).join('')+'</div>'
  after.after(nav)
  const buttons=$$('button',nav)
  buttons.forEach((b,i)=>b.onclick=()=>parts[i].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'}))
  let now=-1
  const mark=()=>{
    const line=innerHeight*.38
    let i=-1
    // A section may still be waiting for its content, or have none.
    parts.forEach((n,k)=>{const there=n.isConnected&&!n.hidden;buttons[k].hidden=!there;if(there&&n.getBoundingClientRect().top<=line)i=k})
    if(i===now)return
    now=i;buttons.forEach((b,k)=>b.toggleAttribute('aria-current',k===i))
    const b=buttons[i],box=nav.firstChild
    if(b)box.scrollTo({left:b.offsetLeft-box.clientWidth/2+b.offsetWidth/2,behavior:'smooth'})
  }
  addEventListener('scroll',mark,{passive:true});mark()
  const grown=new ResizeObserver(mark);grown.observe(root)
  return ()=>{removeEventListener('scroll',mark);grown.disconnect()}
}
