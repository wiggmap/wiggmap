// Eyelid in source-image coordinates. b ranges from open to closed.
export function blink(ctx,x,y,r,b){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(r/10,1)
  ctx.beginPath()
  ctx.moveTo(-11,1)
  ctx.bezierCurveTo(-4,-6,5,-6,11,1)
  ctx.bezierCurveTo(6,1+b*4,-5,1+b*4,-11,1)
  const lid=ctx.createLinearGradient(0,-5,0,4)
  lid.addColorStop(0,'#a4735b');lid.addColorStop(.8,'#ce9e83');lid.addColorStop(1,'#bd8b71')
  ctx.globalAlpha*=b
  ctx.fillStyle=lid;ctx.fill()
  ctx.beginPath();ctx.moveTo(-11,1)
  ctx.bezierCurveTo(-5,-5+9*b,5,-5+9*b,11,1)
  ctx.lineWidth=1.35;ctx.strokeStyle='#593c31';ctx.stroke()
  ctx.restore()
}
