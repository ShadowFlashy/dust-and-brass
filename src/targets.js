import * as T from 'three'
import {group,box,rod,shape,batch} from './art.js'
import {metal,timber} from './surfaces.js'

const iron=metal(0x45403c), edge=metal(0x958876), bolt=metal(0xc0ad8e)
const rail=timber(0xd0a47c), shoe=timber(0xaa7453)

// The face turns on the horizontal pin below the disk. Its centre is
// clear of the post for the entire stroke, including the first rebound.
function stand(base,height){
  box(base,shoe,0,.063,0,.96,.15,.38)
  box(base,rail,0,(height-.084)*.5,0,.15,height-.084,.152)
  for(const s of [-1,1]){
    box(base,shoe,s*.35,.055,0,.136,.14,.71)
    const rise=height*.64-.14
    box(base,rail,s*.213,.14+rise/2,0,.082,Math.hypot(.31,rise),.112).rotation.z=s*Math.atan2(.31,rise)
    for(const z of [-.282,.282])box(base,iron,s*.35,.064,z,.143,.132,.066)
    box(base,iron,s*.345,.073,.193,.141,.129,.012)
    rod(base,bolt,s*.345,.073,.202,.026,.018,'z',6)
  }
  for(const y of [.191,height-.136]){
    box(base,iron,0,y,0,.17,.061,.17)
    rod(base,bolt,0,y,.09,.019,.018,'z',6)
  }
  box(base,iron,0,height-.083,0,.307,.056,.158)
  rod(base,edge,0,height,0,.034,.36,'x',20)
  for(const s of [-1,1]){
    box(base,iron,.131*s,height-.044,0,.052,.092,.114)
    rod(base,iron,s*.131,height,0,.057,.058,'x',20)
    rod(base,bolt,s*.169,height,0,.04,.021,'x',8)
    rod(base,edge,s*.131,height-.057,.059,.014,.014,'z',8)
  }
  batch(base)
}

// One painted surface per plate. Each impact removes a jagged patch of
// enamel and leaves exposed metal. The marks move with the tilted surface.
function enamel(face,paint,radius,i){
  const n=512,canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const c=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=paint.clone()
  material.map=map
  const disc=shape(face,new T.CircleGeometry(radius,72),material,0,0,0)
  disc.castShadow=disc.receiveShadow=false
  function restore(){
    c.save()
    c.translate(n/2,n/2)
    c.rotate(i*Math.PI/2)
    c.drawImage(paint.map.image,-n/2,-n/2,n,n)
    c.restore()
    map.needsUpdate=true
  }
  restore()
  function dent(local){
    c.save()
    c.translate(n*(.5+local.x/(2*radius)),n*(.5-local.y/(2*radius)))
    c.rotate(Math.random()*Math.PI*2)
    const patch=new Path2D()
    for(let k=0;k<29;k++){
      const angle=k*2*Math.PI/29,r=9+Math.random()**2*9
      patch.lineTo(Math.cos(angle)*r,Math.sin(angle)*r)
    }
    patch.closePath()
    c.strokeStyle='#4a332d';c.lineWidth=2.8
    c.stroke(patch)
    c.fillStyle='#cec6af';c.fill(patch)
    c.scale(.83,.83)
    c.fillStyle='#655d55';c.fill(patch)
    c.beginPath();c.arc(0,0,7.7,0,Math.PI*2)
    c.fillStyle='#221d19';c.fill()
    c.strokeStyle='#faf1d5';c.lineWidth=2
    c.beginPath();c.arc(0,0,8.4,.15,1.97);c.stroke()
    for(let j=0;j<20;j++){
      c.rotate(2.4)
      c.fillStyle=j%3?'#443834da':'#fbecd8'
      c.fillRect(13+Math.random()*17,0,1+Math.random()*4,1+Math.random()*2)
    }
    c.restore()
    map.needsUpdate=true
  }
  return {restore,dent}
}

export function steelPlate(world,x,y,z,radius,paint,index){
  const arm=radius+.113,depth=.038
  const base=group(world,x,0,z-depth)
  stand(base,y-arm)
  const face=group(world,x,y,z)
  const hardware=group(face)
  rod(hardware,iron,0,0,-.04,radius+.015,.073,'z',72)
  shape(hardware,new T.TorusGeometry(radius+.004,.01,6,72),edge,0,0,-.004)
  for(const s of [-1,1]){
    box(hardware,s===1?iron:edge,s*.046,-arm+.124,-depth,.043,.249,.048).rotation.z=-s*.136
    rod(hardware,edge,s*.046,-arm,-depth,.05,.077,'x',20)
  }
  // The range bakes the resting shadow once, at reset.
  batch(hardware)
  hardware.traverse(m=>{if(m.isMesh)m.receiveShadow=false})
  const finish=enamel(face,paint,radius,index)
  const pivot=new T.Vector3(x,y-arm,z-depth)
  let velocity=0,last=0
  function rotate(angle){
    face.rotation.x=angle
    face.position.set(0,arm,depth).applyQuaternion(face.quaternion).add(pivot)
  }
  // Both the input ray and the prop are in range space. The inverse pose
  // brings the ray into the plate's tilted plane for scoring and painting.
  const localRay=new T.Ray(),inverse=new T.Matrix4(),local=new T.Vector3()
  function hitTest(ray,worldPoint){
    face.updateMatrix()
    localRay.copy(ray).applyMatrix4(inverse.copy(face.matrix).invert())
    if(localRay.direction.z>=-1e-6)return Infinity
    const distance=-localRay.origin.z/localRay.direction.z
    if(distance<0)return Infinity
    localRay.at(distance,local)
    if(worldPoint)worldPoint.copy(local).applyMatrix4(face.matrix)
    return Math.hypot(local.x,local.y)/radius
  }
  function strike(ray,point,t,moving){
    hitTest(ray,point)
    finish.dent(local)
    if(!moving)return
    // A hit near the top has a longer moment arm than one near the hinge.
    velocity=Math.max(-14.5,velocity-11.9-3.1*local.y/radius)
    last=t
  }
  function swing(t){
    if(velocity===0 && face.rotation.x===0)return
    // Exact damped spring step. The motion is independent of headset fps.
    const dt=Math.max(0,(t-last)/1000)
    last=t
    const angle=face.rotation.x,k=3.35,w=8.7
    const decay=Math.exp(-k*dt),sin=Math.sin(w*dt),cos=Math.cos(w*dt)
    const b=(velocity+k*angle)/w
    const next=decay*(angle*cos+b*sin)
    velocity=decay*w*(b*cos-angle*sin)-k*next
    if(next< -1.08){rotate(-1.08);velocity=Math.abs(velocity)*.24}
    else if(Math.abs(next)<.001 && Math.abs(velocity)<.01){velocity=0;rotate(0)}
    else rotate(next)
  }
  function restore(){
    velocity=0
    rotate(0)
    finish.restore()
  }
  return {x,y,z,base,face,radius,hitTest,strike,swing,restore}
}
