import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {estimateCurls,indexFeed} from './fingers.js'

// Each glove is one continuous skinned mesh. The WebXR assets store all
// joints as siblings. Rebuild five short chains in the wrist's bind space
// so a curl rotates all the joints farther along that finger.
const loader=new GLTFLoader()
const files={}
const leather=new T.MeshStandardMaterial({color:0x75452b,roughness:.72,metalness:.035})
const dark=new T.MeshStandardMaterial({color:0x44291d,roughness:.77})
const thread=new T.MeshStandardMaterial({color:0xc49155,roughness:.81})
const lining=new T.MeshStandardMaterial({color:0x32221d,roughness:.9})
const noise=new Uint8Array(128*128)
for(let i=0;i<noise.length;i++)noise[i]=(i*797+Math.round(80*Math.sin(i*i)))&255
const grain=new T.DataTexture(noise,128,128,T.RedFormat)
grain.wrapS=grain.wrapT=T.RepeatWrapping
grain.repeat.set(5,5)
grain.needsUpdate=true
leather.bumpMap=grain
leather.bumpScale=.00025
function cuff(parent){
  for(const [z,r,h,m] of [[.013,.036,.055,leather],[.011,.037,.021,dark],[-.009,.036,.003,lining],[.004,.0375,.001,thread],[.018,.0375,.001,thread],[.041,.039,.004,dark]]){
    const piece=new T.Mesh(new T.CylinderGeometry(r+.002,r,h,32),m)
    piece.rotation.x=Math.PI/2
    piece.scale.z=.75
    piece.position.z=z
    parent.add(piece)
  }
  const stud=new T.Mesh(new T.SphereGeometry(.005,12,8),new T.MeshStandardMaterial({color:0xd9a055,metalness:.7,roughness:.35}))
  stud.position.set(0,.028,.011)
  stud.scale.y=.5
  parent.add(stud)
}
export function glove(parent,side){
  const root=new T.Group()
  parent.add(root)
  const sign=side==='right'?1:-1
  const bones=[],curls=[0,0,0,0,0],rest=[],base=[]
  const tracked=Array.from({length:25},()=>new T.Matrix4())
  const toLocal=new T.Matrix4()
  root.visible=false
  async function load(){
    const file=await (files[side]??=loader.loadAsync('assets/'+side+'.glb'))
    let src
    file.scene.traverse(m=>{if(m.isSkinnedMesh)src=m})
    const skin=src.skeleton
    const order=skin.bones.map((_,i)=>i)
    if(skin.bones[0].name!=='wrist')order.reverse()
    const wrist=skin.boneInverses[order[0]]
    const geometry=src.geometry.clone().applyMatrix4(wrist)
    const mesh=new T.SkinnedMesh(geometry,leather)
    mesh.frustumCulled=false
    const positions=[]
    for(const [i,index] of order.entries()){
      const bind=wrist.clone().multiply(skin.boneInverses[index].clone().invert())
      const bone=new T.Bone()
      bone.name=skin.bones[index].name
      const p=i===0?-1:i===1||i%5===0?0:i-1
      positions.push(new T.Vector3().setFromMatrixPosition(bind))
      bone.position.copy(positions[i])
      if(p>=0)bone.position.sub(positions[p])
      rest.push(bone.position.clone())
      base.push(new T.Matrix4().extractRotation(bind).invert())
      bones.push(bone)
      ;(p<0?mesh:bones[p]).add(bone)
    }
    mesh.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(order.map(i=>bones[i])))
    root.add(mesh)
    cuff(root)
  }
  load().catch(e=>console.warn('Glove could not load',side,e))
  // Three segment directions per finger in the plane of a held grip.
  // Aim the bones rather than stretching the mesh to reach the wood.
  const turn=new T.Quaternion(),parentRotation=new T.Quaternion()
  const direction=new T.Vector3(),neutral=new T.Vector3()
  function wrap(start,segments,amount){
    parentRotation.identity()
    for(let i=0;i<3;i++){
      const n=start+i
      const [x,y,z]=segments[i]
      direction.set(-sign*y,x,z).normalize()
      neutral.copy(rest[n+1]).normalize()
      turn.setFromUnitVectors(neutral,direction)
      bones[n].quaternion.identity().slerp(turn,amount)
      turn.copy(bones[n].quaternion)
      bones[n].quaternion.premultiply(parentRotation.invert())
      parentRotation.copy(turn)
    }
  }
  function pose(values,dt,weapon=false,pull=0){
    if(!bones.length)return
    for(let i=0;i<25;i++){
      bones[i].position.copy(rest[i])
      bones[i].quaternion.identity()
    }
    for(let i=0;i<5;i++)curls[i]=T.MathUtils.lerp(curls[i],values[i],1-Math.exp(-dt*29))
    // The trigger finger has a shorter stroke while wrapped round the grip.
    for(let f=1;f<=4;f++){
      const n=f*5
      const c=curls[f]
      const trigger=weapon && f===1
      bones[n+1].rotation.x=trigger?-.04-c*.31:-c*1.03
      bones[n+1].rotation.y=sign*c*(f-1)*.067
      bones[n+2].rotation.x=trigger?-.45-c*.76:-1.55*c
      bones[n+3].rotation.x=trigger?-.12-c*.46:-.91*c
    }
    const thumb=curls[0]
    bones[1].rotation.y=-sign*thumb*.39
    bones[1].rotation.x=-thumb*.53
    bones[2].rotation.y=-sign*thumb*.53
    bones[3].rotation.x=-thumb*.67
    if(weapon){
      const a=curls[1],b=Math.max(pull,thumb*.06)
      wrap(1,[[-26+8*b,13+7*b,-20],[1+5*b,4+12*b,-29],[1+5*b,2-8*b,-12]],.85+.15*thumb)
      wrap(6,[[3-9*a,-6,-43],[-3-15*a,-3,-23+36*a],[-4-5*a,-1,-10+19*a]],1)
      wrap(11,[[-34,-3,-27],[-17,0,20],[0,-1,12]],curls[2])
      wrap(16,[[-29,2,-23],[-16,0,21],[1,1,13]],curls[3])
      wrap(21,[[-24,4,-21],[-15,0,13],[0,2,11]],curls[4])
    }
  }
  function direct(frame,hand,ref,world){
    if(bones.length!==25 || !hand || !frame.getJointPose)return false
    for(let i=0;i<25;i++){
      const joint=hand.get(bones[i].name)
      const sample=joint && frame.getJointPose(joint,ref)
      if(!sample)return false
      tracked[i].fromArray(sample.transform.matrix).multiply(base[i])
    }
    for(let i=24;i>=0;i--){
      const p=i===0?-1:i===1||i%5===0?0:i-1
      const local=toLocal.copy(p<0?world.matrixWorld:tracked[p]).invert().multiply(tracked[i])
      const node=p<0?root:bones[i]
      local.decompose(node.position,node.quaternion,node.scale)
    }
    return true
  }
  function attach(item,x,y,z,roll=-Math.PI/2){
    root.position.set(sign*x,y,z).applyQuaternion(item.quaternion).add(item.position)
    root.quaternion.copy(item.quaternion)
    root.rotateZ(sign*roll)
  }
  return {root,pose,direct,attach}
}

export function makeHands(world){
  const feed=indexFeed()
  const pair={left:glove(world,'left'),right:glove(world,'right')}
  // A short folded sleeve continues the desktop support arm past the
  // camera edge. Tracked mode keeps the wrist free to move independently.
  const seam=[[.027,.026],[.033,.036],[.045,.036],[.052,.04],[.061,.042],[.069,.041],
    [.08,.045],[.091,.045],[.113,.042],[.13,.05],[.144,.051],[.16,.048],[.19,.054],[.28,.055]]
  const sleeve=new T.Mesh(new T.LatheGeometry(seam.map(([y,r])=>new T.Vector2(r,y)),24),
    new T.MeshStandardMaterial({color:0x394553,roughness:.93}))
  sleeve.geometry.rotateX(Math.PI/2)
  const vertices=sleeve.geometry.attributes.position
  for(let i=0;i<vertices.count;i++){
    const t=Math.max(0,vertices.getZ(i)-.03)
    const fold=1+.046*Math.cos(160*t+vertices.getX(i)*55)*Math.min(t*25,1)
    vertices.setXYZ(i,vertices.getX(i)*fold-t*.94,vertices.getY(i)*fold-t*.89,vertices.getZ(i))
  }
  sleeve.geometry.computeVertexNormals()
  sleeve.visible=false
  world.add(sleeve)
  const anchor=new T.Object3D()
  let mode=''
  function hide(){sleeve.visible=false;for(const hand of Object.values(pair))hand.root.visible=false}
  function update(frame,t,dt,gun,round,leftHanded,setPose,stroke,lever,stowed,frameReference){
    hide()
    if(!frame || frame.session.visibilityState!=='visible')return
    const sources=Array.from(frame.session.inputSources)
    const type=[]
    for(const side of ['left','right']){
      const hand=pair[side]
      const items=sources.filter(s=>s.handedness===side)
      const input=items.find(s=>!s.hand && s.gamepad) || items[0]
      if(!input)continue
      const dominant=side===(leftHanded?'left':'right')
      const holding=dominant && gun.visible && !stowed && round.mode!==2
      const fingers=items.find(s=>s.hand)
      if(fingers && hand.direct(frame,fingers.hand,frameReference,world)){
        hand.root.visible=true
        type.push('Joints')
        continue
      }
      if(!setPose(frame,input.gripSpace??input.targetRaySpace,anchor))continue
      const raw=feed.read(side,t)
      const c=raw?.slice()??estimateCurls(input.gamepad)
      type.push(raw?'Index':'Estimated')
      if(holding){
        const rifle=round.mode===3
        hand.attach(gun,rifle?.034:.029,rifle?-.077:-.058,rifle?.111:round.mode===4?.108:.126)
        if(rifle){
          hand.root.translateZ(-lever.travel*.091)
          hand.root.translateX(lever.travel*.044*(leftHanded?-1:1))
          hand.root.rotateY((leftHanded?-1:1)*lever.travel*.44)
        }
        // Keep contact when the browser only supplies buttons. Real curls
        // stay independent so a player can lift just their ring finger.
        if(!raw)for(let f=2;f<5;f++)c[f]=.94+.06*c[f]
        c[1]=Math.max(c[1],stroke)
      }else if(!dominant && round.mode===3 && lever.origin){
        hand.attach(gun,.014,-.068,-.192,-Math.PI*.885)
        if(!raw)for(let f=1;f<5;f++)c[f]=.64
      }else{
        // Grip space centres the palm. Target ray space points along
        // an extended finger, even when grip axes differ across devices.
        if(input.targetRaySpace){
          const ray=hand.root
          if(setPose(frame,input.targetRaySpace,ray))anchor.quaternion.copy(ray.quaternion)
        }
        hand.attach(anchor,.02,-.01,.075,-1.15)
      }
      hand.root.visible=true
      const hammer=holding && [0,4].includes(round.mode)
      hand.pose(c,dt,holding,hammer?Math.min(1,Math.max(0,input.gamepad?.axes?.[3]||0)/.72):0)
    }
    mode=[...new Set(type)].join(' + ')
  }
  function desktop(gun,round,stroke,dt,elapsed,lever){
    const hand=pair.right,support=pair.left
    hand.root.visible=gun.visible && round.mode!==2
    support.root.visible=hand.root.visible && round.mode===3 && !round.open
    sleeve.visible=support.root.visible
    if(!hand.root.visible)return
    if(round.mode===3){
      hand.attach(gun,.034,-.077-.044*lever,.111-.091*lever)
      hand.root.rotateY(lever*.5)
      hand.pose([.2,stroke,.94,.96,.96],dt,true)
      support.attach(gun,.014,-.068,-.192,-Math.PI*.885)
      support.pose([.56,.64,.65,.66,.67],dt)
      sleeve.position.set(-.014,-.068,-.192).applyQuaternion(gun.quaternion).add(gun.position)
      sleeve.quaternion.copy(gun.quaternion)
      return
    }
    hand.attach(gun,.029,-.058,round.mode===4?.108:.126)
    const press=round.cocked?T.MathUtils.smoothstep(elapsed,0,85)*(1-T.MathUtils.smoothstep(elapsed,150,276)):0
    hand.pose([.22,stroke,.97,.96,.96],dt,true,press)
  }
  return {hide,update,desktop,get mode(){return mode},start(){feed.start()},stop(){feed.stop();hide();mode=''}}
}
