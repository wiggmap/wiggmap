// Only cities whose captures, credit chain and local notes have been reviewed.
// A missing Cinema URL means the optional handoff should not appear at all.
export const realCities={
  kyoto:{fr:'Kyoto',en:'Kyoto',es:'Kioto',pitch:10,vehicle:'car',
    cinema:'./?view=place&id=kyoto&scene=street&engine=free&at=curtain&look=-90'},
  lisbon:{fr:'Lisbonne',en:'Lisbon',es:'Lisboa',pitch:4,vehicle:'foot',
    cinema:'./studio.html?city=lisbon&stop=1',
    metadata:'https://panoramax.openstreetmap.fr/api/pages/end-user-license-agreement/fr'},
  bangkok:{fr:'Bangkok',en:'Bangkok',es:'Bangkok',yaw:106,pitch:5,vehicle:'taxi',
    cinema:'./studio.html?city=bangkok&stop=2'},
  'new-york':{fr:'New York',en:'New York',es:'Nueva York',pitch:7,vehicle:'foot',
    cinema:'./studio.html?city=new-york&stop=1'}
}
export const isReal=id=>Object.hasOwn(realCities,id)
export const realityURL=(city,lang)=>'./reality.html?'+new URLSearchParams({city,lang})
export const realityFlight=(city,lang)=>'./?'+new URLSearchParams({view:'globe',id:city,lang,pose:'reality'})
