import {district} from './walk-mesh.js'
self.onmessage=({data})=>{
  const mesh=district(data)
  self.postMessage(mesh,[mesh.vertices.buffer,mesh.indices.buffer])
  self.close()
}
