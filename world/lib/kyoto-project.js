// On software-composited WebKit the browser can apply only the affine part
// of matrix3d to an animated canvas even though DOM bounds are correct.
// Project the visible patch with the full perspective divisor on this path.
// No second GL context, readback of the panorama or viewport-sized buffers.
export function unproject(m){
  const [a,d,,g,b,e,,h,,,,,c,f,,i]=m
  return [e*i-f*h,c*h-b*i,b*f-c*e,
    f*g-d*i,a*i-c*g,c*d-a*f,
    d*h-e*g,b*g-a*h,a*e-b*d]
}

function mix(a,b,t){
  const s=256-t
  return ((((a&0xff00ff)*s+(b&0xff00ff)*t)>>>8)&0xff00ff)|
    ((((a>>>8&0xff00ff)*s+(b>>>8&0xff00ff)*t))&0xff00ff00)
}

export function projectPatch(ctx,display,small){
  const {width:w,height:h}=ctx.canvas
  const screen=display.getContext('2d')
  let inverse,frame,out,left,top,sx,sy
  function aim(matrix,W,H){
    inverse=null
    let x0=W,y0=H,x1=0,y1=0
    for(const x of [0,w])for(const y of [0,h]){
      const z=matrix[3]*x+matrix[7]*y+matrix[15]
      if(z<=0){x0=y0=0;x1=W;y1=H;break}
      const u=(matrix[0]*x+matrix[4]*y+matrix[12])/z
      const v=(matrix[1]*x+matrix[5]*y+matrix[13])/z
      x0=Math.min(x0,u);x1=Math.max(x1,u)
      y0=Math.min(y0,v);y1=Math.max(y1,v)
    }
    left=Math.max(0,Math.floor(x0));top=Math.max(0,Math.floor(y0))
    const dx=Math.min(W,Math.ceil(x1))-left,dy=Math.min(H,Math.ceil(y1))-top
    if(dx<1||dy<1){display.hidden=true;return}
    const scale=Math.min(devicePixelRatio,1.5,Math.sqrt((small?128000:325000)/(dx*dy)))
    const width=Math.ceil(dx*scale),height=Math.ceil(dy*scale)
    if(!frame||frame.width!==width||frame.height!==height){
      display.width=width;display.height=height
      frame=screen.createImageData(width,height)
      out=new Uint32Array(frame.data.buffer)
    }
    sx=dx/width;sy=dy/height
    display.style.width=dx+'px';display.style.height=dy+'px'
    display.style.transform='translate('+left+'px,'+top+'px)'
    inverse=unproject(matrix)
  }
  function draw(){
    if(!inverse)return
    const [a,b,c,d,e,f,g,j,k]=inverse
    const src=new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)
    const u=left+sx*.5
    let n=0
    for(let y=0;y<frame.height;y++){
      const v=top+(y+.5)*sy
      let tx=a*u+b*v+c,ty=d*u+e*v+f,tz=g*u+j*v+k
      for(let x=0;x<frame.width;x++,tx+=a*sx,ty+=d*sx,tz+=g*sx){
        const X=tx/tz-.5,Y=ty/tz-.5
        if(tz<=0||X<0||Y<0||X>=w-1||Y>=h-1){out[n++]=0;continue}
        const i=(Y|0)*w+(X|0)
        if(!(src[i]|src[i+1]|src[i+w]|src[i+w+1])){out[n++]=0;continue}
        const fx=X*256&255,fy=Y*256&255
        out[n++]=mix(mix(src[i],src[i+1],fx),mix(src[i+w],src[i+w+1],fx),fy)
      }
    }
    screen.putImageData(frame,0,0)
  }
  return {aim,draw}
}
