// Fixed sky. Seeded multiscale noise for the dust band, no frame loop.
export function sky(canvas) {
  let s=2737
  const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const w=canvas.width=1920,h=canvas.height=1200
  const ctx=canvas.getContext('2d')
  const dust=document.createElement('canvas'), noise=document.createElement('canvas')
  dust.width=960;dust.height=600
  const cloud=dust.getContext('2d'), pen=noise.getContext('2d')
  for(let i=0;i<8;i++){
    const n=noise.width=noise.height=6*2**i
    const dots=pen.createImageData(n,n)
    for(let k=0;k<dots.data.length;k+=4){
      dots.data[k]=rand()*255
      dots.data[k+3]=255
    }
    pen.putImageData(dots,0,0)
    cloud.globalAlpha=1/(i+1)
    cloud.drawImage(noise,0,0,960,600)
  }
  const data=cloud.getImageData(0,0,960,600)
  for(let k=0;k<data.data.length;k+=4){
    const x=(k/4%960)/960,y=Math.floor(k/4/960)/600
    const band=Math.exp(-((y-.9+.82*x-.08*Math.sin(5*x))**2)*13)
    const value=(data.data[k]/139)**5*(.08+.81*band)*x
    data.data.set([6+value*14,13+value*37,23+value*58,255],k)
  }
  cloud.putImageData(data,0,0)
  ctx.drawImage(dust,0,0,w,h)
  for(let i=0;i<6200;i++){
    const x=rand()*w,y=rand()*h,r=rand()**6*1.35+.24
    ctx.fillStyle=rand()<.22?'#ffe3bd':'#d5eaff'
    ctx.globalAlpha=(.2+.65*rand())*Math.min(1,.4+x/w)
    if(r>1.3){ctx.shadowColor='#9ccfff';ctx.shadowBlur=6}
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
    ctx.shadowBlur=0
  }
}
