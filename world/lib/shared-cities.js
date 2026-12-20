// Deliberately readable, unordered and versioned. No per-person ranking,
// household, origin, spending, answers or free-form notes in this format.
export const maxCities=8
export const cityCode=ids=>'WM1/'+[...new Set(ids)].sort().join(',')
export function decodeCities(input,cities){
  const value=input.trim()
  if(value.length>260||!/^WM1\/[a-z0-9-]+(?:,[a-z0-9-]+)*$/.test(value))return null
  const ids=value.slice(4).split(',')
  if(ids.length>maxCities||new Set(ids).size!==ids.length)return null
  return ids.every(id=>cities.some(p=>p.id===id))?ids:null
}
export function both(a,b){return [...new Set(a)].filter(id=>b.includes(id)).sort()}
