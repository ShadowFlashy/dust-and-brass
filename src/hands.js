import {lockTravel} from './rules.js'
import {closeGrip,gripPose} from './grips.js'
import {sleeve} from './sleeve.js'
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
  // The grips run across the palm in wrist space. After the bones bend,
  // keep the soft leather outside the grip, including between thumb and
  // index. A zero radius leaves unheld hands and live joint data alone.
  const contact=new T.Vector4(0,0,0,0)
  const gloveMaterial=leather.clone()
  gloveMaterial.onBeforeCompile=shader=>{
    shader.uniforms.contact={value:contact}
    shader.vertexShader='uniform vec4 contact;\n'+shader.vertexShader.replace(
      '#include <skinning_vertex>',`#include <skinning_vertex>
      if(contact.z>0.0 && abs(transformed.x)<contact.w){
        vec2 delta=transformed.yz-contact.xy;
        float d=length(delta);
        if(d<contact.z)transformed.yz+=delta*(contact.z/max(0.00001,d)-1.0);
      }`)
  }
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
    const mesh=new T.SkinnedMesh(geometry,gloveMaterial)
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
    contact.z=0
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
    contact.z=0
    root.scale.setScalar(1)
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
  function hold(kind,prop,part,live,press){
    if(kind==='forearm')contact.set(-.052,-.061,.022,.16)
    if(kind==='crank' || kind==='steady')contact.set(-.049,-.062,kind==='crank'?.0215:.020,.057)
    gripPose(root,sign,kind,prop,part)
    closeGrip(bones,rest,sign,kind,live,press,part.rotation?.x)
  }
  function pinch(item,single,dt,raw){
    // Only thumb and index are needed for a loose cartridge. Keep the
    // other fingers responsive to the player's grip when curls are present.
    pose(raw??[.75,.8,.82,.9,.95],dt)
    if(!bones.length)return
    root.quaternion.copy(item.quaternion)
    const side=new T.Vector3(sign,-.07,.23).applyQuaternion(item.quaternion.clone().invert())
    const twist=Math.atan2(side.y,side.x)-Math.atan2(-.08,sign*.06)
    root.rotateZ(twist)
    root.rotateX(Math.PI/2)
    root.rotateZ(-sign*Math.PI/2)
    const gap=single?.015:.021
    // In wrist space the loader knob runs across the index and thumb.
    const local=new T.Vector3(-sign*.027,-.060,-.080)
    root.position.copy(item.position)
    root.position.add(new T.Vector3(0,0,single?-.006:.026).applyQuaternion(item.quaternion))
    root.position.sub(local.applyQuaternion(root.quaternion))
    wrap(1,[[-28,8,-17],[-12,-5,-30],[3,-7,-13]],1)
    wrap(6,[[-29,3,-35],[-23,0,9],[-8,2,9]],1)
    if(single){
      wrap(1,[[-26,8,-20],[-14,-3,-30],[0,-9,-11]],1)
      wrap(6,[[-33,3,-31],[-21,1,13],[-5,1,10]],1)
    }
    contact.set(-.060,-.080,gap*.56,.052)
  }
  return {root,pose,direct,attach,hold,pinch}
}

export function makeHands(world,mount,repeater){
  const feed=indexFeed()
  const pair={left:glove(world,'left'),right:glove(world,'right')}
  const arms={left:sleeve(world,-1),right:sleeve(world,1)}
  const head=new T.Vector3(),right=new T.Vector3(),viewQ=new T.Quaternion(),handle=new T.Vector3()
  const anchor=new T.Object3D()
  let mode=''
  function hide(){arms.left.hide();arms.right.hide();for(const hand of Object.values(pair))hand.root.visible=false}
  function fanPose(hand,gun,travel,dt,side){
    const sign=side==='left'?-1:1
    hand.root.visible=true
    hand.root.scale.setScalar(1)
    hand.root.position.set(sign*.147,.165-.128*travel,.021+.025*travel)
      .applyQuaternion(gun.quaternion).add(gun.position)
    hand.root.quaternion.copy(gun.quaternion)
    hand.root.rotateY(sign*Math.PI/2)
    hand.root.rotateX(-.06*travel)
    hand.pose([.34,.1,.11,.14,.21],dt)
  }
  function update(frame,t,dt,gun,round,leftHanded,setPose,stroke,lever,stowed,frameReference,fan=-1,pistolBrace=false,thumbTravel=0,ammo=null){
    hide()
    if(!frame || frame.session.visibilityState!=='visible')return
    const viewer=frame.getViewerPose(frameReference)
    if(!viewer)return
    head.copy(viewer.transform.position)
    world.worldToLocal(head)
    // Locate the shoulders behind the viewer even when looking sideways.
    viewQ.copy(viewer.transform.orientation).premultiply(world.quaternion.clone().invert())
    right.set(1,0,0).applyQuaternion(viewQ)
    right.y=0
    right.normalize()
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
        arms[side].follow(hand.root,head,right)
        type.push('Joints')
        continue
      }
      if(!setPose(frame,input.gripSpace??input.targetRaySpace,anchor))continue
      const raw=feed.read(side,t)
      const c=raw?.slice()??estimateCurls(input.gamepad)
      type.push(raw?'Index':'Estimated')
      const braced=round.mode===3 && lever.origin && !round.open && !stowed
      const crank=side==='right' && round.mode===2 && round.previous!==null && !round.needsStick
      const steady=side==='left' && round.mode===2 && input.gamepad?.buttons[1]?.value>.6 &&
        handle.set(-.082,-.011,.166).applyQuaternion(mount.rig.quaternion).add(mount.rig.position).distanceTo(anchor.position)<.149
      hand.root.visible=true
      hand.root.scale.setScalar(1)
      if(!dominant && ammo){
        hand.pinch(ammo.item,ammo.single,dt,raw)
        arms[side].follow(hand.root,head,right)
        continue
      }
      if(!dominant && pistolBrace && !round.open && !stowed){
        hand.pose(c,dt)
        hand.hold('brace',gun,round.mode===4?.044:.064,raw)
        arms[side].follow(hand.root,head,right)
        continue
      }
      if(!dominant && fan>=0 && !round.open){
        fanPose(hand,gun,fan,dt,side)
        arms[side].follow(hand.root,head,right)
        continue
      }
      if(crank || steady || (holding && round.mode===3) || (!dominant && braced)){
        hand.pose(c,dt)
        if(crank || steady)hand.hold(crank?'crank':'steady',mount.rig,mount.crank,raw)
        else hand.hold(holding?'lever':'forearm',gun,repeater.lever,raw,Math.max(stroke,c[1]))
        arms[side].follow(hand.root,head,right)
        continue
      }
      if(holding){
        hand.attach(gun,.029,-.058,round.mode===4?.108:.126)
        if(!raw)for(let f=2;f<5;f++)c[f]=.94+.06*c[f]
        c[1]=Math.max(c[1],stroke)
      }else{
        // Grip space centres the palm. Target ray space points along
        // an extended finger, even when grip axes differ across devices.
        if(input.targetRaySpace){
          const ray=hand.root
          if(setPose(frame,input.targetRaySpace,ray))anchor.quaternion.copy(ray.quaternion)
        }
        hand.attach(anchor,.02,-.01,.075,-1.15)
      }
      arms[side].follow(hand.root,head,right)
      const hammer=holding && [0,4,5].includes(round.mode)
      hand.pose(c,dt,holding,hammer?Math.min(1,Math.max(0,thumbTravel)/lockTravel):0)
    }
    mode=[...new Set(type)].join(' + ')
  }
  function desktop(gun,round,stroke,dt,elapsed,fan=-1,ammo=null){
    hide()
    const hand=pair.right,support=pair.left
    hand.root.visible=gun.visible && round.mode!==2
    if(!hand.root.visible)return
    hand.root.scale.setScalar(1)
    if(ammo){
      support.root.visible=true
      support.pinch(ammo.item,ammo.single,dt)
      support.root.position.y-=.151*(1-ammo.approach)
      arms.left.follow(support.root)
    }
    if(round.mode===3){
      hand.pose([.2,stroke,.94,.96,.96],dt,true)
      hand.hold('lever',gun,repeater.lever,null,stroke)
      if(!ammo){
        support.root.visible=!round.open
        support.pose([.56,.64,.65,.66,.67],dt)
        support.hold('forearm',gun,repeater.lever)
        arms.left.follow(support.root)
      }
      arms.right.follow(hand.root)
      return
    }
    hand.attach(gun,.029,-.058,round.mode===4?.108:.126)
    if(fan>=0 && !round.open){
      fanPose(support,gun,fan,dt,'left')
      arms.left.follow(support.root)
    }
    const press=round.cocked?T.MathUtils.smoothstep(elapsed,0,85)*(1-T.MathUtils.smoothstep(elapsed,150,276)):0
    hand.pose([.22,stroke,.97,.96,.96],dt,true,press)
    arms.right.follow(hand.root)
  }
  return {hide,update,desktop,get mode(){return mode},start(){feed.start()},stop(){feed.stop();hide();mode=''}}
}
