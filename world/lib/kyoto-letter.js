// The day never hands Connect its transcript, profile, expenses or notes.
// Only a suggested question can be edited. Its tab-local copy is never
// included in a route card. The origin only lives in this page's memory.
import {db,lang,t} from './catalog.js'

const key='wm:kyoto:letter:1'
const subjects=new Set(['housing','transport','budget','work','school','culture','paper'])
const valid=s=>typeof s==='string'&&s.length<=600
const known=id=>typeof id==='string'&&id!=='kyoto'&&Object.hasOwn(db,id)
let letter,origin

function read(){
  if(letter)return letter
  try{
    const draft=JSON.parse(sessionStorage.getItem(key))
    if(draft?.lang===lang&&subjects.has(draft.topic)&&valid(draft.template)&&valid(draft.text))
      return letter=draft
  }catch{}
}
function keep(){
  try{
    sessionStorage.setItem(key,JSON.stringify(letter))
    return true
  }catch{
    try{sessionStorage.removeItem(key)}catch{}
    return false
  }
}
export function clearKyotoLetter(){
  origin=letter=undefined
  try{sessionStorage.removeItem(key)}catch{}
}
export function handoffKyoto({question,topic,origin:from}){
  if(!valid(question)||!question.trim())return clearKyotoLetter()
  if(!subjects.has(topic))topic='culture'
  const previous=read()
  if(previous?.template!==question||previous.topic!==topic){
    letter={lang,template:question,text:question,topic}
    keep()
  }
  origin=known(from)?from:undefined
}
export function kyotoLetter(place){
  const q=new URLSearchParams(location.search)
  if(place?.id!=='kyoto'||q.get('via')!=='kyoto-day')return null
  const draft=read()
  if(!draft||q.get('topic')&&q.get('topic')!==draft.topic)return null
  return {
    get text(){return draft===letter?draft.text:''},
    get from(){return draft===letter?origin:undefined},
    set from(id){if(draft===letter&&known(id))origin=id},
    topic:draft.topic,
    edit(text){
      if(!valid(text))return false
      draft.text=text
      letter=draft
      return keep()
    },
    params:{via:'kyoto-day',topic:draft.topic}
  }
}
export function backToDay(go){
  const button=document.createElement('button')
  button.type='button'
  button.id='kyoto-report'
  button.className='pill'
  button.textContent=t('← Mon bilan','← My day in review','← Mi balance')
  button.onclick=()=>go('place','kyoto',false,{scene:'today'})
  return button
}
