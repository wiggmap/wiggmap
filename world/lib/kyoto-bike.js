// The bicycle stays in the pedestrian's frame, in the coordinates of the
// 1586 × 992 start plate. Only the walker translates it. The silhouette
// excludes background, pavement, arm, bag and skirt.
export const bikeBounds=[894,625,107,250]
export const grip=[965,632]

const [left,top,width,height]=bikeBounds
const tau=2*Math.PI
const layers=new WeakMap()

// Four sampling units per photograph pixel. Paths are authored in a crop
// whose origin in the photograph is (853,601).
const toCrop=c=>{c.translate(853,601);c.scale(.25,.25)}
const rearHole='M390 458 C349 475 401 931 462 1032 C494 1078 511 890 490 720 C474 564 422 429 390 458Z'
const frontHole='M226 406 C198 466 231 791 258 830 C305 863 269 452 226 406Z'
function mount(img){
  const sheet=document.createElement('canvas')
  sheet.width=width*2; sheet.height=height*2
  const c=sheet.getContext('2d')
  c.scale(2,2)
  c.translate(-left,-top)
  toCrop(c)
  function material(path){
    c.save()
    c.clip(new Path2D(path),'evenodd')
    c.drawImage(img,left,top,width,height,(left-853)*4,(top-601)*4,width*4,height*4)
    c.restore()
  }

  // Extend obscured parts slightly behind the moving bag and skirt.
  const chrome=c.createLinearGradient(0,100,0,320)
  chrome.addColorStop(0,'#2d211b')
  chrome.addColorStop(.21,'#856955')
  chrome.addColorStop(.24,'#dbc3a7')
  chrome.addColorStop(.32,'#55382a')
  chrome.addColorStop(.77,'#4e3627')
  chrome.addColorStop(1,'#291e16')
  c.strokeStyle=chrome
  c.lineWidth=11
  c.lineJoin=c.lineCap='round'
  c.stroke(new Path2D('M244 114 L215 112 L229 139 L270 150 L255 310 M256 358 L239 572 M290 119 L351 132'))
  c.stroke(new Path2D('M383 710 Q434 643 510 612 M392 688 L435 712 L444 739 L399 757'))
  c.fillStyle='#563523'
  c.fill(new Path2D('M227 171 L277 168 L273 287 L238 299 Z'))
  // Steering column, rear handle and brake. The hand occludes the grip.
  material('M240 110 L319 117 L307 124 L247 118Z M254 138 Q300 158 333 121 L373 105 L406 114 L411 130 L390 128 L366 117 L299 165 L253 165Z')
  material('M340 129 L408 126 L408 119 L456 120 L497 105 L476 138 L443 141 L485 154 L481 163 L407 149 L400 168 L391 161 L396 142 L343 137Z')
  // Bell, wicker basket, saddle and rack. The hidden strip on the left
  // is covered by the bag. Avoid cutting a hole when it swings clear.
  material('M260 166 Q469 168 484 188 L463 346 L485 352 L477 368 L347 367 L342 414 L328 412 L331 367 L303 359 L243 323 L240 292 L260 281 Q274 230 260 166Z')
  material('M249 332 L360 429 L356 446 L249 350Z M348 366 L461 472 L473 470 L365 366Z')
  // Rubber sidewalls, rims, fixed steel mudguards and tail light.
  material('M219 356 Q168 426 223 721 L244 811 Q255 859 282 855 C335 837 339 635 264 376 Q244 337 219 356Z '+frontHole)
  material('M345 443 C360 354 433 361 476 496 Q508 489 507 553 L503 561 Q542 708 541 888 C539 1038 517 1084 477 1086 C412 1089 350 700 345 443Z '+rearHole)
  // Frame, stays and hubs. Pedals do not turn while coasting.
  material('M338 356 L354 353 L354 690 L386 687 L395 708 L437 700 L450 767 L397 741 L351 731 L350 777 L336 777 L330 734 L290 722 L294 687 L333 691Z')
  material('M339 355 L346 355 L402 720 L384 741Z M231 347 L243 309 L267 356 L253 379 L246 382 L229 372Z')
  material('M223 566 L242 548 L256 555 L251 566 L272 579 L268 602 L233 602 L223 586Z M230 587 L242 584 L300 697 L284 701Z')
  material('M297 683 L323 697 L306 731 L279 723 L250 712 L267 791 L268 811 L236 813 L230 824 L187 829 Q168 817 194 796 L211 784 L254 783 L235 716 L218 719 L219 705 L253 699 L275 702Z')
  material('M392 719 L411 695 L447 689 L478 702 L487 745 L474 774 L492 780 L486 798 L457 798 L433 788 L413 765 L398 756Z')
  material('M386 701 Q445 640 515 600 L521 620 Q448 637 392 709Z M378 735 L505 888 L494 889 L371 745Z')
  material('M526 713 L563 708 Q581 712 568 732 L531 735Z M535 817 Q576 810 581 835 L540 838Z')
  layers.set(img,sheet)
  return sheet
}

// Project two laced spoke flanges and the valve on a rolling rim. Cosine
// measures depth along the street. Divide by depth for the foreshortening
// of the upper and lower halves. Rim clips retain the painted highlights.
const wheelSpecs=[
  [244,591,34,205,64,11,.083,frontHole],
  [429,723,65,278,142,24,.1,rearHole]
]
function spokes(c,wheel,angle){
  const [x,y,a,b,s,hub,perspective,hole]=wheel
  c.save()
  c.clip(wheel.mask??=new Path2D(hole))
  for(let i=0;i<28;i++){
    const side=i%2?1:-1
    const phi=angle+tau*i/28
    const elbow=phi+(i%4<2?.83:-.83)
    const q=Math.cos(phi), r=Math.sin(phi), z=1+q*perspective
    const u=x-a*q/z, v=y+(b*r-s*q)/z
    const gleam=(1-Math.abs(r))**6
    c.lineWidth=2.2
    c.strokeStyle=side>0?'#412e22be':'#302722a1'
    c.beginPath()
    c.moveTo(x+side*hub-3*Math.cos(elbow),y+17*Math.sin(elbow))
    c.lineTo(x+1.12*(u-x),y+1.12*(v-y))
    c.stroke()
    if(gleam>.08){
      c.strokeStyle='#ffefcb'
      const prior=c.globalAlpha
      c.globalAlpha=prior*.77*gleam
      c.stroke()
      c.globalAlpha=prior
    }
    if(i===0){
      c.strokeStyle='#21150fd9'
      c.lineWidth=4
      c.beginPath();c.moveTo(u,v)
      c.lineTo(x+.91*(u-x),y+.91*(v-y))
      c.stroke()
    }
  }
  // One amber spoke reflector rotates with the hub. Its silhouette follows
  // the tangent of the wheel and contracts when viewed edge-on.
  if(hub>20){
    const q=Math.cos(angle-1.6),r=Math.sin(angle-1.6)
    const z=1+.73*q*perspective
    const u=x-.73*a*q/z,v=y+.73*(b*r-s*q)/z
    const dx=.73*a*r/(z*z),dy=.73*(b*(q+.73*perspective)+s*r)/(z*z)
    c.translate(u,v)
    c.rotate(Math.atan2(dy,dx))
    c.scale(.8+Math.hypot(dx,dy)/200,1)
    c.beginPath()
    c.ellipse(0,0,11,5,0,0,tau)
    c.fillStyle='#cf8425dc'
    c.fill()
    c.beginPath()
    c.ellipse(0,-1.7,9,2,0,0,tau)
    c.fillStyle='#ffe2a5ca'
    c.fill()
  }
  c.restore()
}

// d is arc length in metres, not elapsed time: a held wheel stays still.
export function bike(ctx,img,d,t){
  const frame=layers.get(img)||mount(img)
  ctx.save()
  toCrop(ctx)
  spokes(ctx,wheelSpecs[0],d/.34+1.3)
  spokes(ctx,wheelSpecs[1],d/.34)
  ctx.restore()
  ctx.drawImage(frame,left,top,width,height)
}
