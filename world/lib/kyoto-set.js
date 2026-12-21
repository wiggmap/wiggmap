// The same physical set supplies the four lenses and sphere at each stop.
export const places=['start','lantern','curtain','lattice','paper','cross','knot','cotton','kiln','bell','tower']
export const thresholds={door:['door-east','door-south'],sill:['sill-west']}
export const onSet=id=>places.includes(id)||Object.hasOwn(thresholds,id)
// Keep the previous edition's offline generator reproducible.
export const lane=['start','lantern','curtain-north','lattice','paper','cross','knot','cotton','kiln-north','bell']
export const angles=[...lane,'lattice-south','bell-south']
export function production(){
  let cast
  function source(name,folder){
    const img=new Image()
    img.src='media/kyoto/'+folder+'/'+name+'.webp'
    const timer=setTimeout(()=>img.removeAttribute('src'),18000)
    return img.decode().then(()=>img,()=>null).finally(()=>clearTimeout(timer))
  }
  function actors(){
    return cast??=Promise.all([source('figures','presence'),source('rider','crossing'),source('friends','crossing')])
      .then(([original,rider,friends])=>{
        if(original&&rider&&friends)return {original,rider,friends}
        cast=null
        return null
      })
  }
  return {
    actors,
    async view(plate,record){
      const {key}=plate
      const id=key.split('-')[0]
      const lane=places.includes(id)||thresholds[id]?.includes(key)
      const [img,atlas]=await Promise.all([source(key,lane?'crossing/views':'detail'),lane?actors():null])
      record.original=img
      record.cast=atlas
      return img
    },
    clear(){cast=null}
  }
}
