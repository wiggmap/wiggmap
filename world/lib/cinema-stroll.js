// Costumes for the fictional studio ensemble. Texture registration and
// colour work happen on the actor's private canvas, never on a live frame.
import {rider} from './kyoto-rider.js'
import {friend} from './kyoto-friends.js'
import {stridePhase} from './kyoto-stride.js'

const {min,max,sin,cos}=Math
const editions=[
  // Mid-eye, ear, nape, cotton, pleats and exposed skin.
  [223,205,192,218,[1.14,.90,.48],[.61,1.66,1.21],[.98,.93,.91]],
  [635,197,612,617,[.86,.89,1.06],[1.56,1.08,.82],[1,1.02,1.08]],
  [1040,207,1029,1041,[.39,.67,.67],[1.19,1.04,1.21],[.64,.52,.45]]
]

// Dye the unwrapped cloth before it is pleated. The final seam is a whole
// number of repeats, so the print follows a fold even in a full turn.
function print(material,paint){
  const {w,h,rgba}=material
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=4*(j*w+i),colour=paint(i/w,j/(h-1))
    if(!colour)continue
    const light=min(1.35,.49+rgba[k+1]/90)
    for(let n=0;n<3;n++)rgba[k+n]+=(light*colour[n]-rgba[k+n])*colour[3]
  }
}
const cuts=[
  {length:.655,flare:.101,weave({skirt,bag}){
    // Indigo and ochre. Two narrow lines of stitching frame the hem.
    const cream=[239,214,155,.66],ochre=[246,169,88,.82],teal=[81,165,148,.94]
    print(skirt,(u,v)=>{
      if(v<.09)return
      if(Math.abs(v-.935)<.003||Math.abs(v-.971)<.004)return ochre
      if(v>.945&&v<.963&&Math.abs((u*68)%1-.5)<.2)return teal
      if(v>.927)return
      const row=Math.floor(v*10),x=(u*19+row*.5)%1-.5,y=(v*10)%1-.5
      if(x*x+y*y<.002)return ochre
      const wing=Math.abs(x)
      if((wing-.094)**2+2*(y+.107)**2<.009)return cream
      if((wing-.096)**2+3*(y-.036+wing*.66)**2<.01)return teal
    })
    const straw=[163,107,53,.34],twine=[224,183,117,.3]
    print(bag,(u,v)=>((u*38+v*39)%1<.46)!==((u*38-v*39+40)%1<.46)?straw:twine)
  }},
  {length:.772,flare:.132,
    cuff:[[-.14,.033,.04,.16],[-.05,.044,.048,.3],[.08,.049,.048,.39],
      [.35,.041,.046,.52],[.72,.035,.038,.82],[.8,.038,.041,.84],
      [.85,.032,.034,.94],[.96,.03,.032,.98],[.98,.026,.028,1,.77]],
    weave({skirt,bag,strap}){
      const thread=[178,127,99,.29]
      print(skirt,(u,v)=>v>.07&&Math.abs((u*18)%1-.5)<.053?thread:null)
      const russet=[64,26,17,.75]
      print(bag,()=>russet)
      print(strap,()=>russet)
    }
  },
  {length:.716,flare:.058,bagLift:.071,weave({linen,sleeve,bag,strap}){
    // Narrow woven stripes on the two cuts of a blue-green cotton shirt.
    const pin=[145,173,164,.36],seam=[28,67,65,.4]
    print(linen,(u,v)=>Math.abs(v-.31)<.01?seam:
      v>.31&&Math.abs((u*28)%1-.5)<.093?pin:null)
    print(sleeve,(u,v)=>v<.77&&Math.abs((u*9)%1-.5)<.095?pin:null)
    const blue=[23,23,39,.84]
    print(bag,()=>blue)
    print(strap,()=>blue)
  }}
]

export function linenDress(fit,img,heads){
  const [mid,eye,ear,nape,shirt,skirt,skin]=editions[fit.face-4]
  const atlas=document.createElement('canvas'),s=atlas.getContext('2d',{willReadFrequently:true})
  atlas.wardrobe=cuts[fit.face-4]
  atlas.width=1410;atlas.height=1604
  // Only the texture swatches used by the volumetric rig are retained.
  function dye(x,y,w,h,tint,hand=false){
    s.drawImage(img,x,y,w,h,x,y,w,h)
    const p=s.getImageData(x,y,w,h),a=p.data
    for(let i=0;i<a.length;i+=4){
      if(a[i+3]<8)continue
      const u=(i/4)%w,v=Math.floor(i/(4*w))
      const chest=x===242&&v<65&&Math.abs(u-113)<(67-v)*.67&&a[i]-a[i+1]>21
      const dye=chest?skin:tint
      a[i]=max(hand?124:0,a[i]*dye[0])
      a[i+1]*=dye[1]
      a[i+2]*=dye[2]
    }
    s.putImageData(p,x,y)
  }
  dye(242,155,216,209,shirt)
  dye(1126,1147,216,224,shirt)
  dye(236,1183,167,206,shirt)
  dye(239,1390,164,101,skin)
  dye(239,1491,164,93,skin,true)
  dye(55,355,72,54,skin)
  dye(155,364,368,501,skirt)
  dye(680,854,161,87,skin)
  s.drawImage(img,680,941,161,49,680,941,161,49)
  s.drawImage(img,1280,1282,125,236,1280,1282,125,236)
  // Eye level, the point behind the ear, and the back of the bun are kept
  // on the same longitudes through a complete turn.
  s.drawImage(heads,mid-178,7,356,eye-7,283,8,128,77)
  s.drawImage(heads,mid-178,eye,356,411-eye,283,85,128,79)
  s.drawImage(heads,mid-66,396,132,14,323,150,48,15)
  s.drawImage(heads,ear-180,421,354,387,674,9,146,153)
  s.drawImage(heads,nape-179,827,358,418,1167,1001,136,157)
  // The mesh places the bun below the occiput. Use the actual knot of
  // hair rather than the open neck in this lower part of the texture.
  s.drawImage(heads,nape-61,978,122,124,1208,1101,54,56)
  return {rider:atlas}
}

function patch(ctx,x,y,radius,h,alpha){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(radius,h)
  const g=ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(24,16,19,'+alpha+')')
  g.addColorStop(.52,'rgba(26,21,25,'+alpha*.48+')')
  g.addColorStop(1,'rgba(27,20,19,0)')
  ctx.fillStyle=g
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}

// Right hand on the shoulder strap instead of a bicycle. The target moves
// with the upper torso; the armature solves the shoulder and elbow in 3D.
function hold(t,d,angle,depth){
  const phase=stridePhase(d)
  const sway=.016*cos(phase-1.94)+.012*sin(phase-.6)
  const bob=.012*cos(2*phase-.66)+.0016*sin(t*2.9)
  const x=sway-.133,y=-1.219+bob+.005*sin(1.38*t),z=.111+.003*cos(phase)
  const near=z*cos(angle)-x*sin(angle),k=depth/max(.31,depth-near)
  return [(x*cos(angle)+z*sin(angle))*k,(y+1.56)*k-1.56,near,'strap']
}

// A fixed-size render target for each quality band keeps GPU uploads small
// at street scale. A close approach gets the full-resolution weave.
export function studioFigure(fit,scale){
  const ground=Math.round(1.94*scale)
  const w=Math.round(scale*1.52),h=Math.round(3.21*scale)
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=w;canvas.height=h
  canvas.dataset.actor='passer-'+fit.face
  const layer={canvas,ctx,distance:Infinity}
  const geometry={ground,box:[0,0,w,h],scale:scale/fit.size}
  function paint(atlas,t,actor,view,sun){
    const {d}=actor,{angle}=view
    const depth=max(.53,view.depth/fit.size)
    ctx.clearRect(0,0,w,h)
    ctx.save()
    ctx.translate(.5*w,ground);ctx.scale(scale,scale)
    if(fit.kind==='stroll'){
      rider(ctx,atlas.rider,t,d,depth,angle,hold(t,d,angle,depth),patch)
    }else{
      friend(ctx,atlas.friends,fit.kind,t,d,depth,angle,patch,atlas.original)
    }
    // Warm sky on the lit edge and open shade below the waist. The light
    // stays in street coordinates while the camera passes the performer.
    const facing=cos(view.yaw)*sun[0]-sin(view.yaw)*sun[2]
    const light=.64+.17*cos(actor.s*1.07+actor.x)+.16*sin(actor.s*.63)
    ctx.globalCompositeOperation='source-atop'
    const wash=ctx.createLinearGradient(facing*.18,-1.62,-facing*.22,-.18)
    wash.addColorStop(0,'rgba(255,209,149,'+(.105*light)+')')
    wash.addColorStop(.42,'rgba(52,37,48,'+(.11*(1-light))+')')
    wash.addColorStop(1,'rgba(35,25,30,.135)')
    ctx.fillStyle=wash
    ctx.fillRect(-.76,-1.94,1.52,3.21)
    // Ambient occlusion at the hips and a short soft directional shadow,
    // in addition to the contact patches under each grounded shoe.
    ctx.globalCompositeOperation='destination-over'
    const size=min(1,1.56/depth)
    const forward=sin(view.yaw)*sun[0]+cos(view.yaw)*sun[2]
    patch(ctx,0,0,.32,.018+size*.24,.60)
    patch(ctx,-.055*facing,.07*forward*size,.44,.03+size*.46,.26)
    patch(ctx,-.24*facing,.22*forward*size,.36,.025+size*.38,.24*light)
    ctx.restore()
  }
  return {geometry,layer,paint}
}
