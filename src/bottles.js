import * as T from 'three'
import {group,box,rod,batch} from './art.js'
import {timber,metal} from './surfaces.js'

// Radius and height of the foot, shoulder, neck, rolled lip and stopper.
// The same profile defines the hit area, so a near miss beside the neck stays a miss.
const contour=[[0,0],[.081,0],[.098,.009],[.101,.021],[.101,.039],[.098,.045],
  [.098,.274],[.096,.287],[.087,.308],[.059,.336],[.045,.359],[.038,.386],
  [.035,.469],[.044,.474],[.044,.489],[.039,.494],[.038,.507],[0,.507]]

function bottleModel(green){
  const c=document.createElement('canvas')
  c.width=1024
  c.height=768
  const ctx=c.getContext('2d')
  const glass=ctx.createLinearGradient(0,0,0,768)
  const tones=green?['#114638','#68ae7d','#08412d','#177f56','#0d4131','#477e45','#09281f']:
    ['#632810','#e9a23c','#582614','#c66117','#602813','#e19526','#451804']
  ;[0,.13,.29,.41,.88,.95,1].forEach((stop,i)=>glass.addColorStop(stop,tones[i]))
  ctx.fillStyle=glass
  ctx.fillRect(0,0,1024,768)
  // Pale surface reflections over the body. Environment lighting supplies
  // the moving highlights. Avoid a separate scene render for refraction in VR.
  for(const [x,w] of [[307,11],[322,4],[702,24],[248,5],[615,4]]){
    ctx.fillStyle=w>12?'#fff9cf6c':'#f9ffff94'
    ctx.fillRect(x,57,w,180)
    ctx.fillRect(x,275,w,410)
  }
  ctx.fillStyle='#bc8c45'
  ctx.fillRect(0,0,1024,21)
  ctx.fillStyle=green?'#bc4322':'#123f3a'
  ctx.fillRect(0,64,1024,69)
  ctx.fillStyle='#f9cf81'
  for(const y of [65,124,676])ctx.fillRect(0,y,1024,6)
  // The label faces the player at the centre of the cylindrical UV map.
  ctx.textAlign='center'
  ctx.fillStyle='#fff0c8'
  ctx.fillRect(335,377,354,244)
  ctx.strokeStyle=green?'#913623':'#123e3c'
  ctx.lineWidth=7
  ctx.strokeRect(346,388,332,222)
  ctx.fillStyle=ctx.strokeStyle
  ctx.font='bold 34px Georgia'
  ctx.fillText('★  PRAIRIE  ★',512,436,288)
  ctx.fillRect(353,451,318,90)
  ctx.fillStyle='#fff4c9'
  ctx.font='900 82px Georgia'
  ctx.fillText(green?'TONIC':'SODA',512,524,282)
  ctx.fillStyle='#3c2618'
  ctx.font='bold 34px Georgia'
  ctx.fillText('EST. 1874',512,588)
  for(let i=0;i<13000;i++){
    ctx.fillStyle=i%2?'#37160040':'#f5fff434'
    ctx.fillRect(Math.random()*1024,Math.random()*768,Math.random()*4,Math.random()*3)
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const geo=new T.LatheGeometry(contour.map(([r,y])=>new T.Vector2(r,y)),28)
  const {uv,position}=geo.attributes
  for(let i=0;i<uv.count;i++)uv.setY(i,position.getY(i)/.507)
  const mat=new T.MeshStandardMaterial({map,metalness:.22,roughness:.14,envMapIntensity:1.28})
  const mesh=new T.Mesh(geo,mat)
  mesh.receiveShadow=true
  return mesh
}

function crate(parent,x,h,z){
  const stand=group(parent,x,0,z)
  stand.rotation.y=-Math.atan2(x,-z)*.56
  const oak=timber(0xd0a47a), edge=timber(0xeabc8d), nail=metal(0x5d493f)
  box(stand,timber(0x5d412b),0,h*.5,0,.65,h-.045,.423)
  for(let i=0;i<5;i++){
    const plank=i%2?oak:timber(0xc0956b)
    box(stand,plank,0,(i+.5)*(h-.045)/5,.222,.65,(h-.045)/5-.006,.03)
    for(const s of [-1,1])box(stand,plank,s*.332,(i+.5)*(h-.045)/5,0,.025,(h-.045)/5-.006,.45)
  }
  for(const s of [-1,1]){
    box(stand,edge,s*.295,(h-.045)/2,.248,.082,h-.045,.045)
    box(stand,oak,s*.331,(h-.045)/2,-.188,.056,h-.045,.083)
    for(const y of [.054,h-.099])rod(stand,nail,s*.295,y,.272,.011,.006,'z',8)
  }
  for(const y of [.054,h-.099])box(stand,edge,0,y,.248,.512,.083,.045)
  const rise=h-.285
  box(stand,oak,0,(h-.045)/2,.246,Math.hypot(.464,rise),.07,.041).rotation.z=Math.sign(x)*Math.atan2(rise,.464)
  box(stand,edge,0,h-.023,0,.738,.046,.563)
}

// One thin, chipped piece of glass. The visible edge is a lighter colour.
function fragment(){
  const pts=[[0,.59,0],[-.44,-.15,0],[-.21,-.5,0],[.44,-.31,0],[.23,.27,0],[0,0,.13]]
  const pos=[],rgb=[]
  for(let i=0;i<5;i++){
    pos.push(...pts[i],...pts[(i+1)%5],...pts[5])
    rgb.push(1,1,1,.84,.93,.97,.27,.39,.36)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.computeVertexNormals()
  return geo
}

// All four breaks can overlap. Fragments and glints share two draw calls.
function fragments(parent,capacity){
  const count=56
  const shards=new T.InstancedMesh(fragment(),new T.MeshStandardMaterial({
    side:T.DoubleSide,roughness:.12,metalness:.22,envMapIntensity:2.4,vertexColors:true
  }),count*capacity)
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const flash=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    color:0xfff8dd,transparent:true,opacity:.93,depthWrite:false,blending:T.AdditiveBlending
  }),count*capacity)
  const pieces=Array.from({length:count*capacity},()=>({
    start:-Infinity,origin:new T.Vector3(),v:new T.Vector3(),color:new T.Color()
  }))
  const temp=new T.Object3D()
  let active=false
  shards.frustumCulled=flash.frustumCulled=false
  parent.add(shards,flash)
  function clear(){
    active=false
    shards.visible=flash.visible=false
    for(const chip of pieces)chip.start=-Infinity
  }
  function burst(item,ray,t){
    active=true
    const at=ray.at((item.z-ray.origin.z)/ray.direction.z,new T.Vector3())
    const palette=item.green?[0x28b887,0x1e7150,0x8fe0a2,0xc0fff0]:[0xe9a345,0x95511b,0xffcb70,0xffecb2]
    for(let i=0;i<count;i++){
      const chip=pieces[item.index*count+i],u=Math.random()
      const angle=i*2.4,r=i%3?.092:.044
      chip.start=t
      chip.origin.set(item.x+r*Math.sin(angle),item.base+item.height*u,item.z+r*Math.cos(angle))
      const speed=(i%3?1.9:3.3)*(.5+Math.random())
      chip.v.copy(chip.origin).sub(at).normalize().multiplyScalar(speed)
      chip.v.y+=1.38+Math.random()*1.37
      chip.v.x+=Math.cos(angle)*.84
      chip.v.addScaledVector(ray.direction,.75+Math.random())
      chip.size=i<32?.052+Math.random()*.092:.017+Math.random()*.029
      chip.spin=(i%2?-1:1)*(9+Math.random()*22)
      chip.color.set(i%9===1?0xffdea1:palette[i%4])
      // Check where this piece crosses the crate top. Pieces that clear it
      // continue falling to the sand. Solve height + vy * t - 4.905 * t² = 0.
      const top=(chip.v.y+Math.sqrt(chip.v.y**2+19.62*(chip.origin.y-item.base)))/9.81
      const overCrate=Math.abs(Math.abs(chip.origin.x+chip.v.x*top)-1.33)<.315 &&
        Math.abs(chip.origin.z+chip.v.z*top-item.z)<.218
      chip.floor=overCrate?item.base:0
      chip.land=overCrate?top:(chip.v.y+Math.sqrt(chip.v.y**2+19.62*chip.origin.y))/9.81
    }
  }
  function move(t){
    if(!active)return
    let n=0,f=0
    for(const chip of pieces){
      const s=Math.max(0,(t-chip.start)/1000)
      if(s>=1.55)continue
      const flight=Math.min(s,chip.land),bounce=s-flight
      const skid=Math.min(.25,bounce)*(chip.floor?.04:.24)
      temp.position.copy(chip.origin).addScaledVector(chip.v,flight+skid)
      temp.position.y-=4.905*flight*flight
      if(bounce>0)temp.position.y=chip.floor+.008+Math.max(0,1.22*bounce-4.905*bounce*bounce)
      const size=chip.size*(1-T.MathUtils.smoothstep(s,.96,1.55))
      const angle=chip.spin*(.37+flight+Math.min(.2,bounce)*.27)
      const settle=T.MathUtils.smoothstep(bounce,.2,.29)
      const flatX=(Math.floor(angle/Math.PI)+.5)*Math.PI
      const flatY=Math.round(.78*angle/Math.PI)*Math.PI
      temp.rotation.set(T.MathUtils.lerp(angle,flatX,settle),T.MathUtils.lerp(.78*angle,flatY,settle),1.7*angle)
      temp.scale.set(.73*size,size,size)
      temp.updateMatrix()
      shards.setMatrixAt(n,temp.matrix)
      shards.setColorAt(n++,chip.color)
      // A sliver catches the sun briefly as it spins.
      const glint=Math.sin(2.6*angle)
      if(s<.55&&glint>.62){
        const k=(glint-.62)*(1-s/.55)
        temp.scale.set(.035*k,.127*k,.035*k)
        temp.updateMatrix()
        flash.setMatrixAt(f++,temp.matrix)
      }
    }
    shards.count=n
    flash.count=f
    active=shards.visible=n>0
    flash.visible=f>0
    if(n)shards.instanceMatrix.needsUpdate=shards.instanceColor.needsUpdate=true
    if(f)flash.instanceMatrix.needsUpdate=true
  }
  return {clear,burst,move}
}

export function makeBottles(world){
  const root=group(world),stands=group(root),items=[]
  const models=[bottleModel(true),bottleModel(false)]
  for(const s of [-1,1]){
    const base=s<0?.73:.85,z=-4.08
    crate(stands,s*1.33,base,z)
    for(let i=0;i<2;i++){
      const x=s*(i?1.18:1.48),green=(s<0)===(i===0),scale=green?1:.87
      const face=models[green?0:1].clone()
      face.rotation.y=Math.PI+Math.atan2(-x,-z)
      face.position.set(x,base,z)
      root.add(face)
      items.push({x,y:base+.18*scale,z,base,green,scale,face,bottle:true,index:items.length,height:.507*scale})
    }
  }
  batch(stands)
  const chips=fragments(root,items.length)
  function reset(visible){
    root.visible=visible
    chips.clear()
    for(const item of items){
      item.hit=null
      item.face.visible=true
      item.face.scale.set(1,item.scale,1)
    }
  }
  function find(ray){
    if(!root.visible||ray.direction.z>=-.05)return null
    const d=ray.direction,o=ray.origin
    for(const item of items){
      if(item.hit!==null)continue
      const t=((item.x-o.x)*d.x+(item.z-o.z)*d.z)/(d.x*d.x+d.z*d.z)
      const h=(o.y+t*d.y-item.base)/item.scale
      if(t<0||h<0||h>.507)continue
      const i=contour.findIndex(([,y])=>y>=h)
      const [r0,y0]=contour[Math.max(0,i-1)], [r1,y1]=contour[i]
      const radius=T.MathUtils.lerp(r0,r1,(h-y0)/(y1-y0||1))
      if(Math.hypot(o.x+t*d.x-item.x,o.z+t*d.z-item.z)<=radius+.014)return {item,radius:.5}
    }
    return null
  }
  function smash(item,ray,t){
    if(!item.face.visible)return
    item.hit=t
    item.face.visible=false
    chips.burst(item,ray,t)
  }
  function animate(t){
    if(!root.visible)return
    chips.move(t)
    for(const item of items){
      if(item.hit===null)continue
      const s=(t-item.hit)/1000
      if(s<2.6)continue
      item.face.visible=true
      item.face.scale.y=item.scale*T.MathUtils.smoothstep(s,2.6,2.86)
      if(s>=2.86)item.hit=null
    }
  }
  reset(false)
  return {reset,find,smash,animate}
}
