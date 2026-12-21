// The index is produced by the offline factory. Only offer a study for
// which the visitor already has a city in this edition of the atlas.
let request
export function studies(){
  return request??=fetch('media/workshop/index.json')
    .then(r=>r.ok?r.json():[])
    .then(items=>items.filter(item=>/^[a-z][a-z0-9-]*$/.test(item.id)))
    .catch(()=>{request=null;return []})
}
export function studioURL(city,lang){
  return './studio.html?'+new URLSearchParams({city,lang})
}
