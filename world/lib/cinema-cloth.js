// Local, CPU-side depth pass for textured garments, bags and limbs. Keep one
// buffer per performer. The scene compositor still owns the world projection.
const {abs,min,max,ceil,floor}=Math

export function clothBuffer(width=304,height=580){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const painter=canvas.getContext('2d',{willReadFrequently:true})
  const image=painter.createImageData(width,height)
  const depth=new Float32Array(width*height)
  return {canvas,painter,image,depth}
}

// Each ring includes both endpoints of its UV seam, hence sides+1 points.
// Points are already in the tangent plane, in metres below the head. Greater
// toward values are nearer. Texture coordinates are normalised, optionally
// wrapping around U. Adjacent seam vertices should differ in U by one turn.
export function drawCloth(ctx,buffer,parts,scale){
  if(!parts.length)return
  const {canvas,painter,image,depth}=buffer
  const stride=canvas.width,out=image.data
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(const part of parts)for(const v of part.vertices){
    left=min(left,v.x);right=max(right,v.x);top=min(top,v.y);bottom=max(bottom,v.y)
  }
  if(!(right>left&&bottom>top&&scale>0))return
  const px=min(scale,(stride-4)/(right-left),(canvas.height-4)/(bottom-top))
  const width=ceil((right-left)*px)+2,height=ceil((bottom-top)*px)+2
  // Put one extra empty texel around the sample bounds. A larger previous
  // frame must never contribute to the bilinear filter at today's silhouette.
  out.fill(0,0,(height+1)*stride*4)
  depth.fill(-Infinity,0,height*stride)

  function triangle(a,b,c,material,orientation){
    const ax=(a.x-left)*px+1,ay=(a.y-top)*px+1
    const bx=(b.x-a.x)*px,by=(b.y-a.y)*px,cx=(c.x-a.x)*px,cy=(c.y-a.y)*px
    const det=bx*cy-by*cx
    if(abs(det)<.001||orientation*det<0)return
    const {w,h,rgba,wrap}=material
    const startX=(ax+min(0,bx,cx))|0,endX=(ax+max(0,bx,cx))|0
    const startY=(ay+min(0,by,cy))|0,endY=(ay+max(0,by,cy))|0
    const mx=cy/det,my=-cx/det,nx=-by/det,ny=bx/det
    const A=a.light??1,B=(b.light??1)-A,C=(c.light??1)-A
    const invX=wrap?w:w-1.001,invY=h-1.001
    for(let y=startY;y<=endY;y++){
      let m=(startX+.5-ax)*mx+(y+.5-ay)*my
      let n=(startX+.5-ax)*nx+(y+.5-ay)*ny
      for(let x=startX;x<=endX;x++,m+=mx,n+=nx){
        if(m<-.001||n<-.001||m+n>1.001)continue
        const k=y*stride+x,z=a.toward+m*(b.toward-a.toward)+n*(c.toward-a.toward)
        if(z<=depth[k])continue
        depth[k]=z
        const s=a.u+m*(b.u-a.u)+n*(c.u-a.u)
        const u=(wrap?s-floor(s):min(1,max(0,s)))*invX
        const v=min(1,max(0,a.v+m*(b.v-a.v)+n*(c.v-a.v)))*invY
        const X=u|0,Y=v|0,du=u-X,dv=v-Y
        const light=A+m*B+n*C
        const next=X+1===w?4-4*w:4
        for(let l=0;l<3;l++){
          const p=4*(X+Y*w)+l,q=p+4*w
          const a=rgba[p]+du*(rgba[p+next]-rgba[p])
          const b=rgba[q]+du*(rgba[q+next]-rgba[q])
          out[4*k+l]=light*(a+dv*(b-a))
        }
        out[4*k+3]=255
      }
    }
  }
  for(const {vertices:v,sides:n,texture,cap,bottomCap,doubleSided,reverse} of parts){
    const orient=doubleSided?0:reverse?1:-1
    for(let k=0;k+n+1<v.length;k+=n+1){
      for(let i=k;i<k+n;i++){
        const a=v[i],b=v[i+1],c=v[i+n+1],d=v[i+n+2]
        triangle(a,b,c,texture,orient)
        triangle(c,b,d,texture,orient)
      }
    }
    const last=v.length-n-1
    for(let i=1;i<n-1;i++){
      if(cap)triangle(v[0],v[i],v[i+1],texture,0)
      if(bottomCap)triangle(v[last],v[last+i],v[last+i+1],texture,0)
    }
  }
  // Soften the exposed one-pixel silhouette only. Keep the seams between
  // overlapping body parts opaque so the background never shines through.
  const row=4*stride
  for(let y=1;y<height-1;y++){
    for(let i=y*row+7,end=y*row+width*4-1;i<end;i+=4){
      if(!out[i])continue
      const exposed=(!out[i-row])+(!out[i+row])+(!out[i-4])+(!out[i+4])
      if(exposed)out[i]=exposed===1?227:159
    }
  }
  painter.putImageData(image,0,0,0,0,width+1,height+1)
  ctx.drawImage(canvas,0,0,width,height,left-1/px,top-1/px,width/px,height/px)
}
