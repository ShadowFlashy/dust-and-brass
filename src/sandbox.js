import {canPaint,metal,timber} from './surfaces.js'
import * as T from 'three'
import {batch,group,rod,shape,brass,ink} from './art.js'
import {radiusOnPlate} from './rules.js'

// Four cans share the same simple flight: a sideways kick and constant gravity.
export function makeSandbox(world,plates,gun,cylinder){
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
  rod(loader,ink,0,0,0,.054,.03,'z')
  for(let i=0;i<6;i++)rod(loader,brass,.036*Math.sin(i*Math.PI/3),.036*Math.cos(i*Math.PI/3),-.006,.015,.066,'z')
  batch(loader,false)
  const outline=new T.MeshBasicMaterial({color:0x68f9ec})
  const halo=shape(loader,new T.TorusGeometry(.065,.004,6,32),outline,0,0,.036)
  const socket=shape(cylinder,new T.TorusGeometry(.044,.002,6,32),outline,0,0,.044)
  socket.castShadow=halo.castShadow=false
  const hinge=rod(gun,brass,0,-.05,-.055,.009,.1,'x')
  hinge.castShadow=false
  for(let i=0;i<6;i++){
    const hole=rod(cylinder,0x161511,.02*Math.sin(i*Math.PI/3),.02*Math.cos(i*Math.PI/3),.032,.008,.003,'z',18)
    hole.castShadow=false
    hole.name='chamber'
  }
  let carrying=false
  function reset(free){
    rack.visible=free
    carrying=loader.visible=socket.visible=hinge.visible=false
    cylinder.position.x=0
    for(const child of cylinder.children) if(child.name==='chamber')child.visible=false
    for(const item of objects){
      item.hit=null
      item.face.rotation.set(0,0,0)
      item.face.position.set(item.x,item.y,item.z)
    }
  }
  function find(ray){
    for(const item of objects){
      if(item.hit!==null) continue
      const radius=radiusOnPlate(ray.origin,ray.direction,item)
      if(radius<=1) return {item,radius:item.can ? .5 : radius}
    }
    return {radius:Infinity}
  }
  function animate(t,open,leftHanded,vr){
    for(const item of objects){
      if(item.hit===null)continue
      const s=(t-item.hit)/1000
      if(item.can){
        const air=Math.min(s,.94)
        item.face.position.set(item.x+Math.sign(item.x)*air*.74,Math.max(.17,item.y+3.7*air-4.905*air*air),item.z-air*1.95)
        item.face.rotation.x=air*8.35
      } else item.face.rotation.x=-1.42*Math.sin(Math.min(1,s/.85)*Math.PI)
      if(s>=(item.can?2.2:.85)){
        item.hit=null
        item.face.rotation.x=0
        item.face.position.set(item.x,item.y,item.z)
      }
    }
    const sign=leftHanded?1:-1
    cylinder.position.x=open ? .106*sign : 0
    hinge.position.x=.053*sign
    for(const child of cylinder.children) if(child.name==='chamber')child.visible=open
    hinge.visible=socket.visible=open
    loader.visible=open && vr
    if(!open)carrying=false
    if(!carrying)loader.position.set(sign*.32,1.26,-.38)
  }
  function reloadHand(grip,held,finish){
    if(!grip.visible || !held) carrying=false
    const near=grip.position.distanceTo(loader.position)<.135
    if(held && near && grip.visible) carrying=true
    grip.material.color.setHex(near?0x68f9ec:0xffe6a1)
    if(!carrying)return 'Grip the glowing loader below with your free hand'
    loader.position.copy(grip.position)
    const socketPos=cylinder.position.clone().applyQuaternion(gun.quaternion).add(gun.position)
    if(loader.position.distanceTo(socketPos)<.115) {
      finish()
      return 'Loaded'
    }
    return 'Bring the loader to the open cylinder'
  }
  return {reset,find,animate,reloadHand}
}
