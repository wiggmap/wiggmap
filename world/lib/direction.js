import {store} from './catalog.js'

export const intentions=['curious','visit','move']
let temporary
export function intention(){
  if(temporary)return temporary
  const choice=store.read('intention','curious')
  return intentions.includes(choice)?choice:'curious'
}
export function setIntention(choice){
  if(!intentions.includes(choice))return false
  const persisted=store.write('intention',choice)
  temporary=persisted?null:choice
  return persisted
}
