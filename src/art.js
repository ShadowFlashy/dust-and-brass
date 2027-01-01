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
export function rounded(p,c,x,y,z,w,h,d,r=.002){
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

// Each profile uses side-view points along the prop and up.
// A small bevel catches the light along the edges.
export function relief(root,finish,path,width,bevel=.00065){
  const drawing=new T.Shape()
  drawing.moveTo(-path[0][0],path[0][1])
  for(const [z,y,a,b,c,d] of path.slice(1)){
    if(c!==undefined)drawing.bezierCurveTo(-z,y,-a,b,-c,d)
    else if(a!==undefined)drawing.quadraticCurveTo(-z,y,-a,b)
    else drawing.lineTo(-z,y)
  }
  drawing.closePath()
  const geo=new T.ExtrudeGeometry(drawing,{depth:width,curveSegments:9,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
  geo.translate(0,0,-width/2).rotateY(Math.PI/2)
  const {uv,position:v}=geo.attributes
  for(let i=0;i<v.count;i++)uv.setXY(i,v.getY(i)*3+v.getZ(i)*.8,v.getZ(i)*4+v.getX(i))
  return shape(root,geo,finish,0,0,0)
}
