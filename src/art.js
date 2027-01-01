import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Every prop starts as a handful of simple solids. Batch static pieces once.
export function group(parent,x=0,y=0,z=0) {
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
export function shape(parent,geo,color,x,y,z) {
  const mat=color.isMaterial?color:new T.MeshStandardMaterial({color,flatShading:true,roughness:.83})
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}
export const box=(p,c,x,y,z,w,h,d)=>shape(p,new T.BoxGeometry(w,h,d),c,x,y,z)
export function rod(p,c,x,y,z,r,h,axis='y',sides=12,rTop=r) {
  const m=shape(p,new T.CylinderGeometry(rTop,r,h,sides),c,x,y,z)
  if(axis==='z') m.rotation.x=Math.PI/2
  if(axis==='x') m.rotation.z=-Math.PI/2
  return m
}
export function ball(p,c,x,y,z,w,h=w,d=w,sub=0) {
  const m=shape(p,new T.IcosahedronGeometry(1,sub),c,x,y,z)
  m.scale.set(w,h,d)
  return m
}
const mergeParts=new URLSearchParams(location.search).get('batch')!=='off'
export function batch(root,shadows=true) {
  // A repeatable desktop comparison, with the same shadow settings.
  if(!mergeParts) {
    root.traverse(m=>{if(m.isMesh) m.castShadow=m.receiveShadow=shadows})
    return
  }
  const pieces=[]
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  root.traverse(m=>{
    if(!m.isMesh) return
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld))
    geo.deleteAttribute('uv')
    const data=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    const c=m.material.color
    for(let i=0;i<data.count;i++) data.setXYZ(i,c.r,c.g,c.b)
    geo.setAttribute('color',data)
    pieces.push(geo)
    m.geometry.dispose()
    m.material.dispose()
  })
  root.clear()
  const m=shape(root,mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,flatShading:true}),0,0,0)
  m.castShadow=m.receiveShadow=shadows
  return m
}
export function card(p,x,y,z,w,h,paint) {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=Math.round(1024*h/w)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const mesh=shape(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),x,y,z)
  mesh.castShadow=false
  mesh.paint=fn=>{fn(canvas.getContext('2d'),canvas.width,canvas.height);map.needsUpdate=true}
  if(paint) mesh.paint(paint)
  return mesh
}
export const ink=0x202632, brass=0xe6a846, wood=0x944022
export function revolver(parent) {
  const gun=group(parent), frame=group(gun)
  // The barrel points along local -Z, the WebXR target ray.
  rod(frame,ink,0,0,-.177,.018,.226,'z',10)
  rod(frame,brass,0,0,-.275,.019,.012,'z')
  rod(frame,0x3c4651,0,-.019,-.16,.009,.18,'z')
  box(frame,brass,0,.021,-.257,.005,.012,.014)
  box(frame,brass,0,0,-.042,.048,.077,.105)
  box(frame,ink,0,.035,-.042,.034,.013,.106)
  for(const s of [-1,1]) {
    box(frame,ink,s*.015,.045,.002,.009,.014,.017)
    rod(frame,brass,s*.025,0,-.004,.012,.008,'x')
    rod(frame,ink,s*.03,0,-.004,.005,.004,'x')
  }
  const cylinder=group(gun,0,0,-.048)
  rod(cylinder,0x424957,0,0,0,.037,.07,'z',18)
  for(const z of [-.031,.031]) rod(cylinder,brass,0,0,z,.038,.004,'z',18)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    rod(cylinder,ink,.032*Math.sin(a),.032*Math.cos(a),-.004,.007,.041,'z')
  }
  const grip=group(frame,0,-.064,.02)
  grip.rotation.x=-.38
  box(grip,brass,0,-.005,0,.042,.113,.054)
  box(grip,wood,0,-.005,.002,.046,.103,.057)
  box(grip,0x53271e,0,-.055,0,.047,.012,.063)
  for(let i=0;i<11;i++) box(grip,0x743118,0,-.041+i*.007,.03,.044,.002,.003)
  rod(grip,brass,0,.01,0,.012,.049,'x',10)
  const guard=shape(frame,new T.TorusGeometry(.025,.003,6,16),brass,0,-.043,-.032)
  guard.rotation.y=Math.PI/2
  box(frame,ink,0,-.048,-.033,.008,.024,.007).rotation.x=.32
  const hammer=group(gun,0,.014,.008)
  box(hammer,0x48515b,0,.016,.009,.014,.041,.016).rotation.x=.42
  box(hammer,brass,0,.035,.02,.025,.009,.02)
  for(let i=-1;i<=1;i++) box(hammer,ink,0,.04,.02+i*.005,.021,.002,.002)
  batch(frame,false)
  batch(cylinder,false)
  batch(hammer,false)
  return {gun,hammer,cylinder}
}
export function gatling(parent) {
  const rig=group(parent), body=group(rig), rotor=group(rig)
  rod(body,0x9c5e28,0,0,0,.094,.19,'z',20)
  for(const z of [-.09,.06,.098]) rod(body,brass,0,0,z,.099,.016,'z',20)
  rod(body,ink,0,0,.11,.08,.019,'z',20)
  rod(body,brass,0,0,.123,.04,.02,'z',12)
  box(body,wood,-.115,-.04,.104,.046,.16,.053)
  rod(body,brass,0,.13,0,.053,.094,'y',10,.072)
  rod(body,ink,0,.179,0,.074,.013)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    const x=.054*Math.cos(a),y=.054*Math.sin(a)
    rod(rotor,ink,x,y,-.365,.021,.56,'z')
    rod(rotor,0x5c6366,x,y,-.637,.024,.024,'z')
  }
  for(const z of [-.15,-.4,-.575]) rod(rotor,brass,0,0,z,.083,.033,'z',18)
  rod(body,brass,.135,0,.016,.026,.13,'x')
  const crank=group(rig,.2,0,.016)
  box(crank,brass,0,.065,0,.018,.15,.028)
  rod(crank,ink,0,0,0,.021,.024,'x')
  rod(crank,wood,.054,.13,0,.023,.12,'x')
  rod(crank,brass,.116,.13,0,.026,.012,'x')
  batch(body,false)
  batch(rotor,false)
  batch(crank,false)
  return {rig,rotor,crank}
}
