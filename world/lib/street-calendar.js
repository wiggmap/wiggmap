// Suggested walks, no appointment or alarm. Anchor each in the destination
// civil day, including if Sunday and Tuesday have different UTC offsets.
import {dayFrame,serial,atDate,weekday,safeDate,localMinute} from './rhythm.js'

export const todayAt=(place,now=Date.now())=>atDate(Math.floor(localMinute(Math.floor(now/60000),place.zone)/1440))
export function visits(place,tuesday,hour){
  if(!safeDate(tuesday)||weekday(serial(tuesday))!==1||!Number.isInteger(hour)||hour<8||hour>17)return []
  const pair=[]
  for(const gap of [0,5]){
    const day=serial(tuesday)+gap
    if(!safeDate(atDate(day)))return []
    const local=day*1440+60*hour
    const slot=dayFrame(day,place,place).spans.find(s=>s.start+s.bias<=local&&local+30<=s.end+s.bias)
    if(!slot)return []
    pair.push({day:atDate(day),at:(local-slot.bias)*60000})
  }
  return pair
}
export function nextTuesday(place,now=Date.now()){
  const first=serial(todayAt(place,now))+1
  return atDate(first+(8-weekday(first))%7)
}

const stamp=date=>new Date(date).toISOString().replace(/[:\-]|\.\d{3}/g,'')
const escape=value=>value.replace(/[\\,;]/g,'\\$&').replace(/\r\n?|\n/g,'\\n')
// RFC 5545 limits a content line to 75 UTF-8 bytes before folding.
const encoder=new TextEncoder()
function wrapLine(value){
  let bytes=0,text=''
  for(const ch of value){
    const length=encoder.encode(ch).length
    if(bytes+length>75){text+='\r\n ';bytes=1}
    bytes+=length
    text+=ch
  }
  return text
}
export function calendar(place,pair,title,description){
  const issued=stamp(Date.now())
  const entries=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WiggMap//Street notes//EN']
  for(const {at} of pair){
    const utc=stamp(at)
    entries.push('BEGIN:VEVENT','UID:district-'+place.id+'-'+utc+'@wiggmap.com','DTSTAMP:'+issued,
      'DTSTART:'+utc,'DTEND:'+stamp(at+1800000),'CLASS:PRIVATE','TRANSP:TRANSPARENT',
      'SUMMARY:'+escape(title),'DESCRIPTION:'+escape(description),'END:VEVENT')
  }
  entries.push('END:VCALENDAR','')
  return entries.map(wrapLine).join('\r\n')
}
export function downloadVisits(place,pair,title,description){
  const file=new Blob([calendar(place,pair,title,description)],{type:'text/calendar;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file)
  a.download='WiggMap-'+place.id+'-'+pair[0].day+'.ics'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
