import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {grain,metal,solid,timber} from './surfaces.js'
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
  const mat=color.isMaterial?color:solid(color)
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}
export function box(p,c,x,y,z,w,h,d){
  const geo=new T.BoxGeometry(w,h,d)
  if(c.name==='timber')grain(geo,w,h,d)
  return shape(p,geo,c,x,y,z)
}
function rounded(p,c,x,y,z,w,h,d,r=.002){
  return shape(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
}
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
  // A draw call can share one surface finish. Preserve UVs and put the
  // individual tints in vertex colours, then merge each finish separately.
  const sets=new Map()
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  root.traverse(m=>{
    if(!m.isMesh)return
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld))
    const data=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    const c=m.material.color
    for(let i=0;i<data.count;i++)data.setXYZ(i,c.r,c.g,c.b)
    geo.setAttribute('color',data)
    const key=m.material.name
    if(!sets.has(key))sets.set(key,{material:m.material.clone(),pieces:[]})
    sets.get(key).pieces.push(geo)
    m.geometry.dispose()
  })
  root.clear()
  for(const {material,pieces} of sets.values()){
    material.vertexColors=true
    material.color.set(0xffffff)
    const m=shape(root,mergeGeometries(pieces),material,0,0,0)
    m.castShadow=m.receiveShadow=shadows
  }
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
export const ink=metal(0x434950), brass=metal(0xe4b464), wood=timber(0xd88659)
const nickel=metal(0xb9bec1),iron=metal(0x73787b), blue=metal(0x34383d)
export function revolver(parent) {
  const gun=group(parent), frame=group(gun)
  // The barrel points along local -Z, the WebXR target ray.
  rod(frame,ink,0,0,-.183,.014,.222,'z',32,.012)
  for(const z of [-.29,-.093,-.087])rod(frame,iron,0,0,z,.0146,.003,'z',32)
  rod(frame,blue,.01,-.014,-.174,.006,.178,'z',16)
  rounded(frame,nickel,0,.017,-.273,.003,.01,.021)
  rounded(frame,ink,0,.029,-.047,.023,.009,.099)
  rounded(frame,blue,0,-.03,-.046,.031,.011,.11)
  rounded(frame,iron,0,-.001,-.088,.037,.057,.016,.005)
  rounded(frame,ink,0,-.004,.003,.045,.066,.036,.009)
  rod(frame,ink,0,0,-.009,.033,.014,'z',40)
  rod(frame,nickel,0,0,-.016,.031,.002,'z',40)
  for(const s of [-1,1]) {
    rounded(frame,iron,s*.012,.029,.008,.01,.013,.024)
    rod(frame,iron,s*.023,0,.006,.008,.003,'x',18)
    for(const [y,z] of [[0,.006],[-.021,.001]]){
      rod(frame,nickel,s*.024,y,z,.004,.002,'x',18)
      box(frame,blue,s*.0251,y,z,.0004,.001,.006).rotation.x=.5
    }
    rod(frame,brass,s*.011,.033,-.047,.0007,.088,'z',8)
  }
  const cylinder=group(gun,0,0,-.048)
  rod(cylinder,iron,0,0,0,.031,.062,'z',48)
  for(const z of [-.03,.03]) rod(cylinder,nickel,0,0,z,.0314,.0014,'z',48)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    const flute=group(cylinder)
    flute.rotation.z=a
    rounded(flute,ink,0,.0305,-.009,.013,.002,.043,.001)
    rounded(flute,blue,0,.031,.02,.005,.0015,.008)
  }
  const grip=group(frame,0,-.078,.034)
  grip.rotation.x=-.38
  rounded(grip,brass,0,.003,0,.029,.108,.053,.008)
  for(const s of [-1,1]){
    rounded(grip,wood,s*.012,0,0,.019,.099,.056,.009)
    rod(grip,brass,s*.022,-.007,0,.005,.002,'x',20)
    rod(grip,blue,s*.023,-.007,0,.003,.001,'x',20)
  }
  rounded(grip,brass,0,-.051,0,.046,.006,.059)
  const guard=shape(frame,new T.TorusGeometry(.025,.0028,8,36),brass,0,-.041,-.028)
  guard.rotation.y=Math.PI/2
  guard.scale.y=.8
  rounded(frame,iron,0,-.046,-.024,.007,.023,.006).rotation.x=.28
  const hammer=group(gun,0,.008,.018)
  rounded(hammer,iron,0,.016,.004,.012,.042,.014,.004).rotation.x=.26
  rounded(hammer,nickel,0,.034,.018,.016,.008,.032).rotation.x=-.26
  for(let i=0;i<7;i++)box(hammer,ink,0,.036+i*.0008,.012+i*.003,.015,.0016,.0012)
  batch(frame,false)
  batch(cylinder,false)
  batch(hammer,false)
  return {gun,hammer,cylinder}
}
export function gatling(parent) {
  const rig=group(parent), body=group(rig), rotor=group(rig)
  rod(body,metal(0xb88245),0,0,0,.094,.19,'z',40)
  for(const z of [-.09,.06,.098]) rod(body,brass,0,0,z,.099,.016,'z',40)
  rod(body,ink,0,0,.11,.08,.019,'z',40)
  rod(body,brass,0,0,.123,.04,.02,'z',12)
  box(body,wood,-.115,-.04,.104,.046,.16,.053)
  rod(body,brass,0,.13,0,.053,.094,'y',32,.072)
  rod(body,ink,0,.179,0,.074,.013)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    const x=.054*Math.cos(a),y=.054*Math.sin(a)
    rod(rotor,ink,x,y,-.365,.021,.56,'z')
    rod(rotor,iron,x,y,-.637,.024,.024,'z')
  }
  for(const z of [-.15,-.4,-.575]) rod(rotor,brass,0,0,z,.083,.033,'z',18)
  rod(body,brass,.135,0,.016,.026,.13,'x')
  const crank=group(rig,.2,0,.016)
  box(crank,brass,0,.065,0,.018,.15,.028)
  rod(crank,ink,0,0,0,.021,.024,'x')
  rod(crank,wood,.054,.13,0,.023,.12,'x')
  rod(crank,brass,.116,.13,0,.026,.012,'x')
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    rod(body,nickel,.069*Math.sin(a),.069*Math.cos(a),.122,.006,.009,'z',6)
  }
  for(const y of [.11,.125,.166])rod(body,brass,0,y,0,.055+(y-.08)*.2,.005,'y',36)
  rod(body,iron,0,.181,0,.071,.008,'y',36)
  rod(body,blue,0,.186,0,.063,.003,'y',36)
  for(const z of [-.17,-.55])rod(rotor,iron,0,0,z,.08,.008,'z',36)
  batch(body,false)
  batch(rotor,false)
  batch(crank,false)
  return {rig,rotor,crank}
}
