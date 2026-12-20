// Coordinates in a 582×526 optical window of the existing 1586×992 plates.
// Each skyline is bounded by the roofs and canopy of its own foreground.
const scenes={
  start:[0,-.165,'M64 150 L269 105 L352 65 L521 180 L437 333 L453 390 L356 417 L264 456 L182 455 L148 399 L62 331 Z'],
  lantern:[1,.013,'M109 51 L364 21 L534 163 L451 289 L461 361 L391 391 L375 413 L325 455 L284 495 L261 433 L197 359 L166 328 L166 261 L114 242 Z'],
  'curtain-north':[2,-.25,'M29 90 L412 61 L493 189 L427 312 L396 396 L337 441 L263 455 L200 426 L123 370 L85 293 L104 255 Z'],
  lattice:[3,.095,'M68 -45 H426 L557 118 L426 341 L441 369 L374 415 L296 453 L240 403 L177 357 L140 245 Z'],
  paper:[4,-.17,'M140 -50 H445 L482 181 L445 275 L388 341 L348 399 L304 447 L282 443 L254 398 L221 357 L182 267 L187 220 L224 182 L224 156 Z'],
  cross:[5,-.20,'M116 -60 H459 L503 139 L442 281 L398 359 L316 451 L290 456 L259 423 L174 340 L171 246 L195 156 Z'],
  knot:[6,.01,'M85 -80 H501 V258 L465 315 L391 336 L309 454 L252 388 L202 335 L151 266 Z'],
  cotton:[7,.125,'M81 -80 H448 L493 69 L431 188 L447 257 L421 296 L381 368 L320 428 L270 431 L206 380 L176 301 L106 233 Z'],
  'kiln-north':[8,.182,'M139 -80 H491 L416 159 L469 226 L430 302 L383 335 L336 371 L286 395 L236 389 L196 332 L167 267 L108 232 Z'],
  bell:[9,.024,'M188 -80 H582 V315 L426 389 L347 469 L223 469 L132 338 L92 176 L188 96 Z']
}
export const skylineKey=key=>Object.hasOwn(scenes,key)?'tower':null
const W=582,H=526
function panel(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}

// One cutout in tower.webp reused at every distance. The lower floors can
// disappear behind trees. Trace each overhanging eave once in source pixels.
const spire=
  'M290 70 l4 10 -1 8 2 11 -3 5 5 8 -1 28 3 4 1 92 -5 5 -1 6 4 9 6 -1 -2 14 '+
  'Q345 289 388 286 L385 293 363 348 334 350 334 356 Q376 358 400 353 L369 411 340 414 340 421 '+
  'Q393 428 409 424 L378 476 344 478 344 487 Q385 496 426 489 L388 542 356 544 356 559 '+
  'Q396 568 435 570 L398 628 L394 657 L415 671 L428 815 H150 L160 671 L191 654 L187 628 L151 570 '+
  'Q191 567 227 559 L227 544 193 542 155 490 Q192 496 234 488 L234 478 199 475 169 424 '+
  'Q202 428 241 421 L241 414 210 411 180 353 Q203 358 245 356 L245 351 216 349 190 286 '+
  'Q234 294 277 269 L278 256 282 257 286 248 286 240 281 236 283 144 284 140 Z'

function fade(ctx,x1,y1,x2,y2){
  const gradient=ctx.createLinearGradient(x1,y1,x2,y2)
  gradient.addColorStop(0,'#000')
  gradient.addColorStop(1,'#0000')
  ctx.globalCompositeOperation='destination-in'
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height)
}

function mountains(c,sky,x,y,slope){
  // The sun remains at (913,287) on all plates at the same pitch. Only the
  // far-left ridge blends into a slope that follows each foreground plate.
  c.drawImage(sky,x-50,y-34,646,554)
  if(Math.abs(slope)<.03)return
  const west=panel(275,488)
  west.setTransform(1,slope,0,1,x,y-slope*411)
  west.drawImage(sky,-50,-34,646,554)
  west.resetTransform()
  fade(west,141,0,274,0)
  fade(west,0,136,0,84)
  c.drawImage(west.canvas,0,0)
  west.canvas.width=0
}

// Blend the near roofline with a small offscreen soft shadow so WebKit and
// Chromium get the same feathering without relying on context.filter.
function matte(c,path){
  const mask=panel(W/2,H/2)
  mask.setTransform(.5,0,0,.5,-W,0)
  mask.shadowColor='#000'
  mask.shadowOffsetX=W
  mask.shadowBlur=8
  mask.fill(new Path2D(path))
  c.globalCompositeOperation='destination-in'
  c.drawImage(mask.canvas,0,0,W,H)
  mask.canvas.width=0
}

export function skyline(key,img,master,skyImg){
  if(!skylineKey(key)||!master||!skyImg)return img
  const [index,slope,outline]=scenes[key]
  const c=panel(W,H)
  // 4 m between stations. The spire sits 32 model metres beyond the final
  // station. Small fitted offsets compensate for the source lens and pitch.
  const scale=32/(32+40-index*4)
  const dx=index===9?17:0,dy=index===9?27:0
  mountains(c,skyImg,dx,dy,slope)
  c.save()
  c.translate(291,462-index+(index===9?17:0))
  c.scale(scale*1.12,scale*1.05)
  c.translate(-291,-630)
  c.clip(new Path2D(spire))
  c.imageSmoothingQuality='high'
  c.drawImage(master,645,68,310,747,143,68,310,747)
  c.restore()
  const x=411+dx,y=287+dy
  const haze=c.createRadialGradient(x,y,8,x,y,225)
  haze.addColorStop(0,'rgba(255,222,130,0)')
  haze.addColorStop(.12,'rgba(255,194,88,.03)')
  haze.addColorStop(.43,'rgba(248,156,82,.12)')
  haze.addColorStop(1,'rgba(162,158,173,.14)')
  c.fillStyle=haze
  c.fillRect(0,0,W,H)
  matte(c,outline)
  const out=panel(1586,992)
  out.drawImage(img,0,0,1586,992)
  out.drawImage(c.canvas,502,0)
  c.canvas.width=0
  return out.canvas
}
