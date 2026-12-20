// The prepared sphere and perspective pairs have the same camera centres
// as the original plates. Keep the low-data edition free of cast assets.
export const lane=['start','lantern','curtain-north','lattice','paper','cross','knot','cotton','kiln-north','bell']
export const places=lane.map(name=>name.replace('-north',''))
export const angles=[...lane,'lattice-south','bell-south']

export function production(){
  let cast
  function source(name,folder){
    const img=new Image()
    img.src='media/kyoto/'+folder+'/'+name+'.webp'
    return img.decode().then(()=>img,()=>null)
  }
  return {
    async view(plate,record){
      const {key}=plate
      const prepared=angles.includes(key)
      if(lane.includes(key))cast??=source('figures','presence')
      const [img,atlas]=await Promise.all([source(key,prepared?'presence/views':'detail'),lane.includes(key)?cast:null])
      if(!img||lane.includes(key)&&!atlas){
        if(!atlas&&lane.includes(key))cast=null
        record.original=prepared?await source(key,'detail'):null
        return record.original
      }
      record.original=atlas||img
      if(atlas)record.rider=atlas
      return img
    },
    clear(){cast=null}
  }
}
