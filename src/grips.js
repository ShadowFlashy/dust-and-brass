import * as T from 'three'

// Each row describes three directions from knuckle to fingertip. Bones keep
// their original lengths. Mirror X for a left hand. The cylinder runs across
// the palm, so every finger curves round it in its own YZ plane.
const cylinder=[
  [[-7,-24,14],[19,-22,-17],[6,0,-13]],
  [[1,-44,-14],[1,-19,16],[1,-2,12]],
  [[0,-46,-10],[0,-21,18],[0,-2,12]],
  [[0,-43,-13],[0,-22,14],[0,-5,12]],
  [[-1,-31,-17],[-1,-18,6],[0,-8,10]]
]
// Express the rifle directions in the lever's inclined opening. The last
// three fingers go through it. The index stays clear of the moving loop.
const lever=[
  [[4,15,-26],[1,1,-34],[0,-6,-13]],
  [[-4,-3,-43],[-8,-5,-22],[-7,-1,-11]],
  [[-46,0,0],[-22,16,0],[-3,12,0]],
  [[-42,6,-1],[-22,16,0],[-4,12,0]],
  [[-34,9,0],[-17,11,0],[-6,11,0]]
]
// The fore-end is wider than the crank. The tips rest along its sides.
const support=[
  [[-6,-23,14],[17,-27,1],[9,-4,-12]],
  [[1,-44,-16],[0,-19,8],[0,-8,8]],
  [[0,-46,-13],[0,-21,8],[0,-8,8]],
  [[0,-43,-15],[0,-21,6],[0,-7,7]],
  [[-1,-31,-20],[-1,-16,3],[0,-9,4]]
]
const tilt=.65
const C=Math.cos(tilt), S=Math.sin(tilt)
const handFrame=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new T.Vector3(0,-S,C),new T.Vector3(1,0,0),new T.Vector3(0,C,S)))
const supportFrame=new T.Quaternion().setFromEuler(new T.Euler(Math.PI,Math.PI/2,0,'YXZ'))
const axis=new T.Vector3(1,0,0)
const aim=new T.Vector3(),from=new T.Vector3(),parent=new T.Quaternion(),rotate=new T.Quaternion()

export function closeGrip(bones,rest,side,kind,live,press=0,open=0){
  if(bones.length!==25)return
  const onLever=kind==='lever'
  for(let f=0;f<5;f++){
    const directions=(kind==='forearm' || kind==='brace'?support:onLever?lever:cylinder)[f]
    const start=f===0?1:5*f+1
    parent.identity()
    for(let i=0;i<3;i++){
      const n=start+i
      let [x,y,z]=directions[i]
      if(onLever && f===1){
        // Slide the index out of the guard as the lever starts to swing.
        const ready=[[-9,-20,-36],[-16-4*press,-8+4*press,-16+9*press],[-11,0,0]][i]
        const t=T.MathUtils.smoothstep(open,0,.24)
        x=T.MathUtils.lerp(ready[0],x,t)
        y=T.MathUtils.lerp(ready[1],y,t)
        z=T.MathUtils.lerp(ready[2],z,t)
      }
      if(onLever)aim.set(side*(C*z-S*y),x,C*y+S*z)
      else aim.set(side*x,y,z)
      aim.normalize()
      from.copy(rest[n+1]).normalize().applyQuaternion(parent)
      rotate.setFromUnitVectors(from,aim).multiply(parent)
      // A relaxed Index finger can uncurl. A closed finger stops at the
      // surface, even if the player continues to squeeze the controller.
      const bend=live && !(onLever && f>1)?T.MathUtils.smoothstep(live[f],.06,.57):1
      bones[n].quaternion.copy(parent).invert().multiply(rotate)
      if(bend<1)bones[n].quaternion.slerp(identity,1-bend)
      parent.copy(rotate)
    }
  }
}
const identity=new T.Quaternion()

// Use the transforms of the animated parts, independently of camera pose.
// The crank knob spins freely in the palm. Its centre orbits the shaft,
// but the player's wrist never has to turn through a full revolution.
export function gripPose(root,side,kind,gun,part){
  const pos=root.position,q=root.quaternion
  root.scale.setScalar(kind==='lever'?.935:1)
  if(kind==='lever'){
    pos.set(side*.045,.069,.036).applyAxisAngle(axis,.418)
    pos.add(aim.set(0,-.038,.099)).applyQuaternion(part.quaternion).add(part.position)
    q.copy(part.quaternion).multiply(rotate.setFromAxisAngle(axis,.418)).multiply(handFrame)
    if(side<0)q.set(q.x,-q.y,-q.z,q.w)
  }else if(kind==='forearm' || kind==='brace'){
    // Support hand below the walnut fore-end, palm facing upwards.
    if(kind==='brace')pos.set(side*.065,-.142,part)
    else pos.set(side*.061,-.070,-.28)
    q.copy(supportFrame)
    if(side>0)q.set(q.x,-q.y,-q.z,q.w)
  }else if(kind==='crank'){
    pos.set(.064,.13,0).applyQuaternion(part.quaternion).add(part.position)
    pos.y+=.049
    pos.z+=.062
    q.identity()
  }else{
    pos.set(-.131,-.013,.228)
    q.setFromAxisAngle(aim.set(0,0,1),Math.PI/2)
  }
  pos.applyQuaternion(gun.quaternion).add(gun.position)
  q.premultiply(gun.quaternion)
}
