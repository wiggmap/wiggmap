// Tiny entry index for the atlas. Do not fetch a walk, its archive or
// alternative media before the visitor selects a destination.
export const sets={
  kyoto:{
    name:'Higashiyama',back:'kyoto',cover:'kyoto-lane',score:'ink',
    compare:{lane:'yasaka'}
  },
  'rio-de-janeiro':{
    name:'Ipanema',back:'rio',cover:'rio-beach',score:'cove',
    compare:{beach:'ipanema'}
  }
}
export const walkable=Object.keys(sets)
export const hasStreet=id=>Object.hasOwn(sets,id)
