// Same shaders and projection as the in-page renderer. Only the worker owns
// this drawing surface. Picking and keyboard navigation stay on the page.
import {gpu,software} from './planet.js'

let draw,engine
self.onmessage=async({data})=>{
  try{
    if(data.canvas){
      const {canvas,lite,blobs,cells}=data
      const gl=!lite&&canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false})
      if(!lite&&(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096))throw Error('Use page context')
      canvas.addEventListener(gl?'webglcontextlost':'contextlost',()=>self.postMessage('fallback'),{once:true})
      const images=await Promise.all(blobs.map(blob=>createImageBitmap(blob)))
      draw=gl?gpu(canvas,gl,images,cells):software(canvas,images,cells)
      engine=gl?'3d':'2d'
      for(const img of images)img.close()
      self.postMessage('initialized')
      return
    }
    draw(data.state,data.sun,data.moving)
    self.postMessage(engine)
  }catch{
    self.postMessage('fallback')
  }
}
