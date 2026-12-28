// All amounts in the model are integer hundredths of the chosen unit.
// Equal periods of 30 days keep events reproducible regardless of civil dates.
export function simulate({cash,move,deposit,rent,living,income,first}){
  if(![cash,move,deposit,rent,living,income].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=9999999999)||
     !Number.isInteger(first)||first<1||first>60)return null
  let balance=cash,minimum=cash,lowDay=0,shortDay=0
  const days=[]
  for(let day=1;day<=60;day++){
    const monthly=day===1||day===31
    const pay=day===first||day===first+30?income:0
    // Round cumulative outgoings, so that each 30-day total is exact.
    const expense=Math.round(day*living/30)-Math.round((day-1)*living/30)
    const out=expense+(monthly?rent:0)+(day===1?move+deposit:0)
    const opening=balance
    balance-=out
    if(balance<minimum){minimum=balance;lowDay=day}
    if(!shortDay&&balance<0)shortDay=day
    const beforePay=balance
    balance+=pay
    days.push({day,opening,out,pay,expense,beforePay,balance})
  }
  return {days,minimum,shortDay,lowDay,balance,needed:cash-minimum}
}
