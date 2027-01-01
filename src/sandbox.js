import * as T from 'three'
import {batch,group,rod,shape,brass,ink} from './art.js'
import {radiusOnPlate} from './rules.js'

// Four cans share the same simple flight: a sideways kick and constant gravity.
export function makeSandbox(world,plates,gun,cylinder){
  const rack=group(world)
  const cans=[-2.32,-.79,.79,2.32].map(x=>{
    const y=.96,z=-5.32
    const base=group(rack,x,0,z)
    rod(base,0x904321,0,.37,0,.32,.74)
    for(const h of [.07,.57,.72])rod(base,ink,0,h,0,.33,.045)
    batch(base,false)
    const face=group(rack,x,y,z)
    rod(face,0xad281a,0,0,0,.154,.4)
    for(const h of [-.192,0,.192])rod(face,h?0x9ca5ae:0xffe6be,0,h,0,.16,h?.032:.14)
    batch(face,false)
    return {x,y,z,face,radius:.186,can:true}
  })
  const objects=[...cans,...plates]
  const loader=group(world)
  rod(loader,ink,0,0,0,.054,.03,'z')
  for(let i=0;i<6;i++)rod(loader,brass,.036*Math.sin(i*Math.PI/3),.036*Math.cos(i*Math.PI/3),-.006,.015,.066,'z')
  batch(loader,false)
  const outline=new T.MeshBasicMaterial({color:0x68f9ec})
  const halo=shape(loader,new T.TorusGeometry(.065,.004,6,32),outline,0,0,.036)
  const socket=shape(cylinder,new T.TorusGeometry(.052,.004,6,32),outline,0,0,.044)
  socket.castShadow=halo.castShadow=false
  const hinge=rod(gun,brass,0,-.05,-.055,.009,.1,'x')
  hinge.castShadow=false
  for(let i=0;i<6;i++){
    const hole=rod(cylinder,ink,.021*Math.sin(i*Math.PI/3),.021*Math.cos(i*Math.PI/3),.036,.009,.004,'z')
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
