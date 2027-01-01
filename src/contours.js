// Shared visual primitives for the two long props. All are static meshes.
// A profile can turn around an axis, or change width and height independently.
import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {shape,rod,box,relief} from './art.js'
import {tempered,deep,nickel,gunmetal} from './prop-finishes.js'

export function turn(p,m,x,y,z,axis,outline,n=32){
  const g=new T.LatheGeometry(outline.map(([distance,r])=>new T.Vector2(r,distance)),n)
  if(axis==='x')g.rotateZ(-Math.PI/2)
  if(axis==='z')g.rotateX(Math.PI/2)
  return shape(p,g,m,x,y,z)
}
export function ring(p,m,x,y,z,r,w,axis='z',n=32){
  const g=new T.TorusGeometry(r,w,6,n)
  if(axis==='x')g.rotateY(Math.PI/2)
  if(axis==='y')g.rotateX(Math.PI/2)
  return shape(p,g,m,x,y,z)
}
export function sweep(p,m,points,r,n=18){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return shape(p,new T.TubeGeometry(path,n,r,7),m,0,0,0)
}
export function strut(p,m,a,b,r,end=r,n=14){
  const from=new T.Vector3(...a),to=new T.Vector3(...b)
  const centre=from.clone().lerp(to,.5)
  const mesh=rod(p,m,...centre,r,from.distanceTo(to),'y',n,end)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize())
  return mesh
}
export function screw(p,x,y,z,r,axis='x',angle=.43,m=tempered){
  const s=axis==='x'?Math.sign(x):axis==='z'?Math.sign(z):1
  const head=rod(p,m,x,y,z,r,r*.44,axis,16)
  const slot=box(p,deep,x,y,z,axis==='x'?r*.12:r*1.52,axis==='y'?r*.12:r*.2,axis==='x'?r*1.52:r*.2)
  slot.position[axis]+=s*r*.2
  slot.rotation[axis]=angle
  return head
}
export function boss(p,x,y,z,r,axis='x'){
  rod(p,gunmetal,x,y,z,r*1.31,r*.29,axis,24)
  ring(p,nickel,x,y,z,r*1.13,r*.088,axis,20)
  screw(p,x,y,z,r,axis,.51,tempered)
}

export function sculpt(p,m,points,width,bevel=.001){
  const mesh=relief(p,m,points,width,bevel)
  const g=mesh.geometry.scale(1000,1000,1000)
  toCreasedNormals(g,.85).scale(.001,.001,.001)
  return mesh
}

// A ring is [distance along the length, half-width, top, bottom, bend].
// Narrow rings at the grip and a curved end face give a shaped stock.
// Duplicate the first vertex to put the texture seam underneath the prop.
export function loft(p,m,sections,power=.84,n=32){
  const positions=[],uv=[],indices=[]
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),power)
  const first=sections[0][0],length=sections.at(-1)[0]-first
  sections.forEach(([z,r,top,base,bend=0],i)=>{
    for(let j=0;j<=n;j++){
      const a=Math.PI*(1+2*j/n),h=curve(Math.cos(a))
      const q=(h+1)/2
      positions.push(r*curve(Math.sin(a)),base+(top-base)*q,z-bend*(1-h*h))
      uv.push(j/n,.03+.94*(z-first)/length)
      if(i && j){
        const b=i*(n+1)+j,d=b-n-1
        indices.push(d-1,b-1,b,d-1,b,d)
      }
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  const normal=g.attributes.normal
  for(let i=0;i<sections.length;i++){
    const a=i*(n+1)
    const v=new T.Vector3().fromBufferAttribute(normal,a)
    v.add(new T.Vector3().fromBufferAttribute(normal,a+n)).normalize()
    normal.setXYZ(a,v.x,v.y,v.z);normal.setXYZ(a+n,v.x,v.y,v.z)
  }
  return shape(p,g,m,0,0,0)
}
