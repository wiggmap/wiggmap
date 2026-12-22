import {receipts} from './kyoto-receipts.js'

// Fictional appointment at 09:00. The duration of the first leg is fixed
// so users can pause, read or explore the model without a running timer.
export const appointment=9*60
export const wake=8*60+15
export const leave=d=>wake+(d.late?10:0)
export const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export function tally(d,tea=d.tea,route=d.transport){
  const firstLeg=5, stop=tea&&tea!=='skip'?10:0
  const ride=route==='bus'?15:route==='foot'?30:0
  const depart=leave(d)+firstLeg+stop
  const drink=stop?receipts[tea].value:0
  const fare=route==='bus'?receipts.bus.value:0
  return {depart,arrival:depart+ride,margin:appointment-depart-ride,
    drink,fare,spent:drink+fare,remaining:d.cap-drink-fare,ride,stop,firstLeg}
}
