import {timber,metal,painted,texture,targetPaint,sage} from './surfaces.js'
import * as T from 'three'
import {group,shape,box,ball,rod,batch,card,brass} from './art.js'

let seed=173
const random=()=>((seed=seed*16807%2147483647)/2147483647)
const between=(lo,hi)=>lo+(hi-lo)*random()
const dark=timber(0xb08a70), plank=timber(0xefcca6), tan=timber(0xffeed3)
function desert(world) {
  const sky=new T.MeshBasicMaterial({map:texture('foothills'),side:T.BackSide,depthWrite:false,fog:false})
  const dome=shape(world,new T.SphereGeometry(130,64,40),sky,0,1.6,0)
  dome.rotation.y=.48
  dome.scale.y=.84
  dome.castShadow=dome.receiveShadow=false
  const scene=world.parent
  scene.environment=texture('light')
  scene.environment.mapping=T.EquirectangularReflectionMapping
  scene.environmentRotation.y=.48
  scene.environmentIntensity=.58

  // Keep the targets level, then let the ground roll toward the foothills.
  const geo=new T.PlaneGeometry(86,86,112,112)
  geo.rotateX(-Math.PI/2)
  const pos=geo.attributes.position,uv=geo.attributes.uv
  const colours=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    const outer=T.MathUtils.smoothstep(Math.hypot(x,z),8,24)
    const swell=Math.sin(x*.72+z*.44)*Math.sin(z*.67)+Math.cos(x*.35)
    pos.setY(i,outer*(swell*.49+random()*.35)+between(-.025,.012))
    uv.setXY(i,x/4.2+Math.sin(z*.8)*.047,z/4.2+Math.cos(x*.74)*.06)
    const v=.88+.07*swell+between(-.11,.1)
    colours.push(v,v*.95,v*.92)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geo.computeVertexNormals()
  const soil=new T.MeshStandardMaterial({map:texture('gravel'),normalMap:texture('gravel-n',false),normalScale:new T.Vector2(.7,.7),vertexColors:true,roughness:.98})
  const field=shape(world,geo,soil,0,-.015,0)
  field.castShadow=false
  // Small patches of occlusion under the stands keep them grounded in shade.
  const occlusion=group(world)
  const shade=new T.MeshBasicMaterial({transparent:true,opacity:.67,depthWrite:false,vertexColors:true})
  const verts=[],rgba=[]
  for(const [x,z,r] of [[-3.58,-6,.8],[-1.79,-7.25,.8],[0,-6.35,.8],[1.79,-7.25,.8],[3.58,-6,.8]]){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=a+Math.PI/8
      verts.push(x,.003,z,x+r*Math.cos(b),.003,z+r*Math.sin(b),x+r*Math.cos(a),.003,z+r*Math.sin(a))
      rgba.push(.012,.009,.006,1,.012,.009,.006,0,.012,.009,.006,0)
    }
  }
  const geoShade=new T.BufferGeometry()
  geoShade.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geoShade.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  shape(occlusion,geoShade,shade,0,0,0).castShadow=false
  return soil.map
}

// Draw the dry grass in one mesh. Each blade has a dark base and pale tip.
function scrub(world){
  const pos=[],tint=[]
  function tuft(x,z,size){
    const green=random()>.66
    for(let i=0;i<28;i++){
      const a=between(0,6.28),dx=Math.cos(a),dz=Math.sin(a)
      const r=random()*.48*size,h=between(.34,1.13)*size
      const w=between(.013,.05)*size,lean=between(.15,.83)*size
      const u=x+dx*r,v=z+dz*r
      pos.push(u-dz*w,-.05,v+dx*w,u+dz*w,-.05,v-dx*w,u+dx*lean,h,v+dz*lean)
      const c=between(.45,1.16)
      tint.push(.047,.031,.013,.095,.074,.022,green?.32*c:.78*c,green?.33*c:.54*c,.19*c)
    }
  }
  for(let i=0;i<360;i++){
    const x=between(-16,16),z=between(-19,7)
    if(Math.abs(x)<4.2 && z>-8)continue
    const s=between(.14,.66)
    tuft(x,z,s)
    if(i%3===0)tuft(x+.27,z+.14,s*.6)
  }
  for(let i=0;i<96;i++){
    const x=between(-5,5),z=between(-8,-2)
    if(Math.abs(x)<3 && z>-5)continue
    tuft(x,z,between(.04,.2))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.computeVertexNormals()
  const stalks=shape(world,geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}),0,0,0)
  stalks.castShadow=false
}
function saloon(p) {
  const g=group(p,-9.15,0,-15.7)
  g.rotation.y=.5
  box(g,dark,0,1.85,0,5.8,3.7,3)
  for(let i=0;i<17;i++) box(g,i%2?plank:timber(0xd0a47d),0,.14+i*.224,1.52,5.95,.208,.11)
  for(const x of [-2.84,-1,1,2.84]){
    box(g,dark,x,1.9,1.62,.16,3.8,.15)
    box(g,dark,x,1.42,2.76,.14,2.86,.14)
  }
  for(const x of [-1.9,1.9]){
    box(g,dark,x,1.5,1.62,1.18,1.39,.14)
    box(g,painted(0x233440),x,1.5,1.7,.98,1.18,.08)
    box(g,tan,x,1.5,1.78,1.1,.07,.07)
    box(g,tan,x,1.5,1.78,.07,1.25,.07)
  }
  box(g,0x140e0b,0,1.34,1.61,1.46,2.52,.08)
  for(const x of [-.34,.34]) for(let i=0;i<10;i++)
    box(g,plank,x,.73+i*.14,1.72,.62,.129,.09)
  for(let i=0;i<3;i++) box(g,plank,0,.04+i*.11,2.8-i*.3,6.45,.12,2.35)
  box(g,dark,0,2.89,2.25,6.5,.18,2.18).rotation.x=.18
  box(g,tan,0,3.93,0,6.36,.18,3.35)
  box(g,dark,0,3.84,1.68,4.87,1.29,.21)
  for(let i=0;i<5;i++)box(g,timber(0x825c40),0,3.36+i*.235,1.788,4.82,.226,.025)
  for(const s of [-1,1]){
    box(g,tan,s*2.51,3.83,1.78,.125,1.35,.17)
    box(g,tan,s*2.72,2.4,2.78,.11,.88,.12).rotation.z=s*.67
    for(let i=0;i<7;i++)box(g,plank,s*(1.16+i*.25),.73,2.81,.056,.87,.056)
    box(g,plank,s*1.94,1.16,2.81,1.72,.079,.09)
  }
  for(let i=0;i<17;i++)box(g,dark,-2.91+i*.365,2.84,2.34,.07,.17,2.22).rotation.x=.18
  for(const y of [3.23,4.44]) box(g,tan,0,y,1.8,5,.075,.08)
  return g
}
function windmill(p) {
  const g=group(p,9.3,0,-15.5)
  for(const x of [-1,1]) for(const z of [-1,1]) {
    box(g,dark,x*.53,2.6,z*.53,.13,5.32,.13).rotation.set(-z*.135,0,x*.135)
  }
  for(let i=0;i<5;i++){
    const w=1.77-i*.265
    box(g,plank,0,i+.38,w*.5,w+.08,.11,.11)
    for(const k of [-1,1]) box(g,dark,0,i+.86,w*.5,.065,Math.hypot(w-.1,1),.065).rotation.z=k*Math.atan(w-.1)
  }
  box(g,dark,0,5.15,0,.54,.35,.92)
}
function barrel(p,x,z){
  rod(p,plank,x,.51,z,.397,1.02,'y',24)
  for(const y of [.08,.32,.78,.96]) rod(p,metal(0x504b43),x,y,z,.409,.05,'y',24)
  rod(p,dark,x,1.028,z,.35,.02)
}
export function makeRange(world) {
  world.add(new T.HemisphereLight(0xfff8f2,0xf3c99e,.96))
  const fill=new T.DirectionalLight(0xffedd7,.54)
  fill.position.set(-5,5,7)
  world.add(fill)
  const sun=new T.DirectionalLight(0xffddaa,3.15)
  sun.position.set(9,8,-20)
  sun.target.position.set(0,0,-6)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:48})
  sun.shadow.bias=-.0002
  sun.shadow.normalBias=.012
  world.add(sun,sun.target)
  const stone=desert(world)
  scrub(world)
  const town=group(world)
  const sign=saloon(town)
  const title=card(world,0,0,0,4.34,1.1)
  title.position.copy(sign.localToWorld(new T.Vector3(0,3.83,1.808)))
  title.rotation.y=sign.rotation.y
  function letter(){
    title.paint((c,w,h)=>{
      c.clearRect(0,0,w,h)
      c.font='bold 179px Georgia,serif'
      c.textAlign='center'
      c.fillStyle='#cfb791'
      c.fillText('S A L O O N',w/2,h*.75,w-70)
      for(let i=0;i<17500;i++)c.clearRect(random()*w,random()*h,random()*5,random()*3)
    })
  }
  letter()
  windmill(town)
  const wheel=group(world,9.3,5.18,-14.55)
  for(let i=0;i<14;i++){
    const blade=group(wheel)
    blade.rotation.z=i*Math.PI/7
    box(blade,metal(0x6a5747),0,.8,0,.026,1.59,.026)
    box(blade,i%2?painted(0x93492e):metal(0xa6a7a4),0,1.28,0,.354,.82,.055).rotation.y=.38
  }
  for(const r of [.88,1.59])shape(wheel,new T.TorusGeometry(r,.018,6,56),metal(0x765544),0,0,.01)
  rod(wheel,brass,0,0,0,.22,.35,'z')
  batch(wheel,false)
  for(const z of [-9.5,-19.2]){
    for(let i=-8;i<=8;i++){
      const x=i*2.25
      box(town,dark,x,.61,z,.145,between(1.23,1.43),.158).rotation.z=between(-.05,.05)
      for(const y of [.48,.99]) box(town,plank,x+1.12,y,z+.09,2.21,.13,.09).rotation.z=between(-.03,.03)
    }
  }
  for(const [x,z] of [[-5.06,-6.8],[-5.7,-6.1],[5.3,-7.3],[5.95,-7.6],[3.1,-11],[-4.5,-9]])barrel(town,x,z)
  for(let i=0;i<185;i++){
    const x=between(-16,16),z=between(-18,6)
    const s=between(.025,.36)*(Math.abs(x)<4 && z>-8?.22:1)
    ball(town,i%2?0x927966:0x766050,x,-.025,z,s,s*.71,s*.86,1)
  }
  // Irregular rocks and clumps of sage soften the boundary with the sky.
  const ridge=group(world)
  const rockFinish=new T.MeshStandardMaterial({map:stone,roughness:.96})
  rockFinish.name='sandstone'
  const finish=[0xb2bacc,0xcecfd1,0xc0bcc3].map(colour=>{
    const m=rockFinish.clone()
    m.color.setHex(colour)
    return m
  })
  for(let i=0;i<72;i++){
    const x=between(-24,24),z=between(-26,-13),r=between(.4,1.8)
    const b=ball(ridge,finish[i%3],x,between(-.4,.46),z,r*1.6,r*.96,r*1.23,1)
    b.rotation.set(between(0,.7),between(0,6),between(-.45,.45))
  }
  const leaves=sage()
  function plant(x,z,size){
    const base=between(0,2)
    for(let i=0;i<3;i++){
      const plane=shape(ridge,new T.PlaneGeometry(size,size),leaves,x,size*.42,z)
      plane.rotation.y=base+i*Math.PI/3
      plane.rotation.x=between(-.27,.27)
    }
  }
  for(let i=0;i<110;i++)plant(between(-22,22),between(-20,-10),between(.68,2.38))
  for(let i=0;i<42;i++)plant((i%2?1:-1)*between(4.5,12),between(-8,7),between(.38,1.3))
  for(const x of [-4.3,-2.36,-1.7,.8,2.33,4.2])plant(x,between(-9.3,-7.95),between(.4,.8))
  batch(ridge,false)
  const paint=targetPaint()
  const plates=[]
  for(let i=0;i<5;i++){
    const x=(i-2)*1.79, y=[1.25,1.89,1.47,1.89,1.25][i], z=[-6,-7.25,-6.35,-7.25,-6][i]
    const radius=.49
    const base=group(world)
    box(base,dark,x,y/2,z-.2,.145,y,.18)
    box(base,plank,x,.085,z,.92,.21,.63)
    for(const k of [-1,1]) box(base,plank,x+.165*k,.41,z-.07,.095,.85,.11).rotation.z=.42*k
    batch(base)
    const face=group(world,x,y,z)
    rod(face,metal(0x4c403a),0,0,-.041,radius+.013,.075,'z',64)
    batch(face)
    const disc=shape(face,new T.CircleGeometry(radius,64),paint,0,0,0)
    disc.rotation.z=i*1.87
    disc.castShadow=false
    const marker=group(world,x,y,z+.01)
    const gold=new T.MeshBasicMaterial({color:0xffcd56})
    const ring=shape(marker,new T.TorusGeometry(.535,.021,6,64),gold,0,0,0)
    ring.castShadow=false
    const arrow=group(marker,0,.81,0)
    for(let s of [-1,1]){
      box(arrow,0x5a2817,.107*s,0,0,.333,.132,.039).rotation.z=s*.62
      box(arrow,gold,.107*s,.01,.03,.295,.084,.045).rotation.z=s*.62
    }
    for(const piece of arrow.children) piece.castShadow=false
    plates.push({x,y,z,radius,marker,arrow,face,base})
  }
  batch(town)
  return {plates,wheel}
}
