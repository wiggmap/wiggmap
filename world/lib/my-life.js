// What the visitor said about their own life, for this tab only. Never in the
// address, never in storage, never sent. A page may read it to avoid asking twice.
const told={income:null,now:{},question:null}
export const myIncome=()=>told.income
export function tellIncome(value){told.income=value&&value.value>=0?value:null}
// Today's life in euros: rent, food per day, transport per month, minutes per day.
export const myNow=told.now
// A question prepared on one page and opened, still private, on another.
export function askLater(place,text){told.question={place,text}}
export function pendingQuestion(place){
  const q=told.question
  if(q?.place!==place)return null
  told.question=null
  return q.text
}
