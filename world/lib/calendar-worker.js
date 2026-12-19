import {analyse,compareDays} from './calendar-engine.js'
self.onmessage=({data})=>{
  const {job,list}=data
  if(list){
    for(const p of list)self.postMessage({id:p.id,summary:compareDays({...job,p})})
    self.postMessage({done:true})
  }else self.postMessage(analyse(job))
}
