import {makeBottles} from './bottles.js'
import {canPaint,metal,timber} from './surfaces.js'
import * as T from 'three'
import {batch,group,rod,shape,brass,ink} from './art.js'
import {radiusOnPlate} from './rules.js'

// Four cans share the same simple flight: a sideways kick and constant gravity.
export function makeSandbox(world,plates,gun,cylinder){
  const bottles=makeBottles(world)
  const rack=group(world), label=canPaint(), tin=metal(0xc9c9c5)
  const cans=[-2.32,-.79,.79,2.32].map(x=>{
    const y=.96,z=-5.32
    const base=group(rack,x,0,z)
    for(let j=0;j<14;j++){
      const a=j*2*Math.PI/14
      const plank=shape(base,new T.BoxGeometry(.143,.8,.042),timber(j%2?0xe5b690:0xfbd7af),.295*Math.sin(a),.345,.295*Math.cos(a))
      plank.rotation.y=a
    }
    rod(base,timber(0xcaa783),0,.741,0,.308,.045,'y',24)
    for(const h of [.07,.57,.72])rod(base,ink,0,h,0,.329,.038,'y',28)
    batch(base)
    const face=group(rack,x,y,z)
    const can=rod(face,label,0,0,0,.15,.389,'y',36)
    can.rotation.y=Math.PI/2-x*.16
    can.castShadow=false
    const rims=group(face)
    for(const h of [-.192,-.168,.168,.192])rod(rims,tin,0,h,0,.155,.009,'y',36)
    rod(rims,ink,0,.2,0,.127,.005,'y',36)
    rod(rims,tin,0,.203,0,.119,.004,'y',36)
    batch(rims,false)
    return {x,y,z,face,radius:.186,can:true}
  })
  const objects=[...cans,...plates]
  const loader=group(world)
  rod(loader,ink,0,0,0,.033,.02,'z')
  for(let i=0;i<6;i++)rod(loader,brass,.02*Math.sin(i*Math.PI/3),.02*Math.cos(i*Math.PI/3),-.016,.008,.043,'z')
  batch(loader,false)
  const outline=new T.MeshBasicMaterial({color:0x68f9ec})
  const halo=shape(loader,new T.TorusGeometry(.048,.002,6,32),outline,0,0,.036)
  const socket=shape(cylinder,new T.TorusGeometry(.044,.002,6,32),outline,0,0,.044)
  socket.castShadow=halo.castShadow=false
  const cartridge=group(world)
  rod(cartridge,brass,0,0,0,.009,.042,'z',24)
  rod(cartridge,ink,0,0,-.024,.008,.012,'z',18,.003)
  batch(cartridge,false)
  const tip=shape(cartridge,new T.TorusGeometry(.025,.002,6,24),outline,0,0,.022)
  const portRing=shape(world,new T.TorusGeometry(.027,.002,6,28),outline,0,0,0)
  tip.castShadow=portRing.castShadow=false
  let carrying=false,gateMode=false,waitRelease=false
  function aimSocket(port){
    portRing.position.copy(world.worldToLocal(port.getWorldPosition(new T.Vector3())))
    portRing.position.z+=.012
  }
  function reset(free,glass){
    bottles.reset(glass)
    rack.visible=free
    waitRelease=carrying=loader.visible=socket.visible=cartridge.visible=portRing.visible=false
    cylinder.position.x=0
    for(const item of cans){
      item.face.scale.setScalar(1)
      item.hit=null
      item.face.rotation.set(0,0,0)
      item.face.position.set(item.x,item.y,item.z)
    }
  }
  function find(ray,cansOnly=false){
    const bottle=!cansOnly && bottles.find(ray)
    if(bottle)return bottle
    for(const item of objects){
      if((item.can && item.hit!==null) || (cansOnly && !item.can)) continue
      const radius=item.hitTest?item.hitTest(ray):radiusOnPlate(ray.origin,ray.direction,item)
      if(radius<=1) return {item,radius:item.can ? .5 : radius}
    }
    return {radius:Infinity}
  }
  function animate(t,open,leftHanded,vr,gate){
    bottles.animate(t)
    for(const item of cans){
      if(item.hit===null)continue
      const s=(t-item.hit)/1000
      const air=Math.min(s,.93)
      const bounce=Math.max(0,Math.min(.22,s-.93))
      item.face.position.set(item.x+Math.sign(item.x)*(air*.74+bounce*.38),
        Math.max(.155,item.y+3.7*air-4.905*air*air)+4.905*bounce*(.22-bounce),item.z-air*1.95-bounce*.49)
      item.face.rotation.x=air*8.35+bounce*.4
      if(s>1.75)item.face.scale.setScalar(1-T.MathUtils.smoothstep(s,1.75,1.98))
      if(s>=1.98){
        item.face.rotation.x=0
        item.face.position.set(item.x,item.y,item.z)
        item.face.scale.setScalar(T.MathUtils.smoothstep(s,1.98,2.2))
        if(s>=2.2)item.hit=null
      }
    }
    const sign=leftHanded?1:-1
    gateMode=!!gate
    socket.visible=open && !gateMode
    loader.visible=open && vr && !gateMode
    portRing.visible=open && gateMode
    cartridge.visible=portRing.visible && vr
    if(portRing.visible)aimSocket(gate)
    if(!carrying)cartridge.position.set(sign*.28,1.235,-.33)
    if(!open)carrying=false
    if(!carrying)loader.position.set(sign*.32,1.26,-.38)
  }
  function reloadHand(grip,held,finish){
    const item=gateMode?cartridge:loader
    if(!grip.visible || !held)carrying=waitRelease=false
    if(waitRelease)return 'Release the grip for the next round'
    const near=grip.position.distanceTo(item.position)<.135
    if(held && near && grip.visible) carrying=true
    grip.material.color.setHex(near?0x68f9ec:0xffe6a1)
    if(!carrying)return gateMode?'Grip one cartridge with your free hand':'Grip the glowing loader below with your free hand'
    item.position.copy(grip.position)
    const socketPos=gateMode?portRing.position:world.worldToLocal(socket.getWorldPosition(new T.Vector3()))
    if(item.position.distanceTo(socketPos)<(gateMode?.088:.115)) {
      carrying=false
      waitRelease=gateMode
      finish()
      return 'Loaded'
    }
    return gateMode?'Bring the cartridge to the side gate':'Bring the loader to the open cylinder'
  }
  return {reset,find,animate,reloadHand,smash:bottles.smash}
}
