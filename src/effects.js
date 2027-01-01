import * as T from 'three'
import {group,rod,brass,batch,card} from './art.js'

// Every hit gets a short flash, a scatter of solid chips and some dust.
// Consecutive hits have independent lifetimes. All the moving streaks
// share one draw call and the flying debris shares another.
function particles(world){
  const count=8,perHit=42
  const rand=(min,max)=>min+Math.random()*(max-min)
  function texture(paint){
    const c=document.createElement('canvas')
    c.width=c.height=128
    paint(c.getContext('2d'))
    return new T.CanvasTexture(c)
  }
  function bloom(c,x,y,r,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'rgba(255,255,255,'+alpha+')')
    g.addColorStop(.33,'rgba(255,255,255,'+alpha*.55+')')
    g.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  const flare=texture(c=>{
    bloom(c,64,64,63,.74)
    bloom(c,64,64,29,1)
  })
  const smoke=texture(c=>{
    for(let i=0;i<80;i++){
      const a=i*2.4,r=rand(0,40)
      bloom(c,64+r*Math.cos(a),64+r*Math.sin(a),rand(9,24),rand(.12,.42))
    }
  })
  const streak=texture(c=>{
    c.translate(64,64);c.scale(.35,1)
    bloom(c,0,0,64,1)
    c.fillStyle='#fff'
    c.beginPath();c.moveTo(-9,-47);c.lineTo(9,-47);c.lineTo(0,60);c.fill()
  })
  function sprite(map,bright){
    const material=new T.SpriteMaterial({map,depthWrite:false,transparent:true,
      blending:bright?T.AdditiveBlending:T.NormalBlending})
    const s=new T.Sprite(material)
    s.visible=false
    world.add(s)
    return s
  }
  function pool(geometry,material){
    const mesh=new T.InstancedMesh(geometry,material,count*perHit)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=mesh.visible=false
    mesh.count=0
    world.add(mesh)
    return mesh
  }
  const sparks=pool(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:streak,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}))
  const chips=pool(new T.TetrahedronGeometry(1),new T.MeshStandardMaterial({roughness:.7,flatShading:true}))
  const bursts=Array.from({length:count},()=>({
    start:-Infinity,centre:new T.Vector3(),flash:sprite(flare,true),puff:sprite(smoke,false),
    pieces:Array.from({length:perHit},()=>({v:new T.Vector3(),color:new T.Color()}))
  }))
  const matrix=new T.Object3D(),tint=new T.Color()
  const plates=new Set()
  let cursor=0

  function impact(ray,z,t,face,moving){
    const b=bursts[cursor++%count]
    b.start=t
    if(face?.strike){
      plates.add(face)
      face.strike(ray,b.centre,t,moving)
    }else{
      // The can's front surface sits in front of its centre plane.
      ray.at((z+(face?.can ? .146 : 0)-ray.origin.z)/ray.direction.z,b.centre)
    }
    const steel=!!face?.strike,wood=face && !steel && !face.can
    b.flash.material.color.setHex(wood?0xffddaa:0xffcb70)
    b.puff.material.color.setHex(wood?0xd29352:0xffedcd)
    b.puff.material.rotation=rand(0,6.28)
    b.puffIntensity=wood ? .65 : steel ? .36 : .2
    const fan=rand(.2,Math.PI-.2)
    for(const [i,p] of b.pieces.entries()){
      p.spark=!wood && i<(steel?26:14)
      const speed=p.spark?rand(2,7.3):rand(.7,3.8)
      const a=i%3?rand(0,Math.PI*2):fan+rand(-.45,.45)
      p.v.set(Math.cos(a)*speed,Math.sin(a)*speed+(p.spark ? .6 : 1.55),rand(.75,3.5))
      p.spin=rand(9,32)
      p.life=p.spark?rand(.105,.32):rand(.32,.68)
      p.width=p.spark?rand(.068,.135):rand(.008,.025)
      p.length=p.spark?rand(.11,.33):p.width*rand(1.2,wood?4.7:2.2)
      p.color.setHex(p.spark?(i%4?0xffad48:0xfff0c1):wood?(i%2?0xa5653e:0xf7d590):
        [0xccc6a6,0xffedc4,0x6a5641,0xc34029][i%4])
    }
  }
  function animate(t){
    for(const plate of plates)plate.swing(t)
    chips.count=sparks.count=0
    for(const b of bursts){
      const s=Math.max(0,(t-b.start)/1000)
      b.flash.visible=s<.115
      b.puff.visible=s<.56
      if(s>.69)continue
      if(b.flash.visible){
        b.flash.position.copy(b.centre)
        b.flash.position.z+=.04
        b.flash.scale.setScalar(.68-4*s)
        b.flash.material.opacity=1-s/.115
      }
      if(b.puff.visible){
        b.puff.position.copy(b.centre)
        b.puff.position.x+=s*.24
        b.puff.position.y+=s*.64
        b.puff.position.z+=.065+s*.55
        b.puff.scale.setScalar(.24+1.4*s)
        b.puff.material.opacity=b.puffIntensity*(1-s/.56)**1.4
      }
      for(const p of b.pieces){
        if(s>=p.life)continue
        const age=s/p.life
        const mesh=p.spark?sparks:chips
        const dt=p.spark?s*(1-.32*age):s
        matrix.position.copy(b.centre).addScaledVector(p.v,dt)
        matrix.position.y-=4.905*s*s
        matrix.position.z+=.027
        if(matrix.position.y<.012)continue
        tint.copy(p.color)
        if(p.spark){
          // Heads point along the instantaneous velocity. Tails cool to orange.
          matrix.rotation.set(0,0,Math.atan2(-p.v.x,p.v.y-9.81*s))
          matrix.scale.set(p.width*(1-.55*age),p.length*(1-.86*age),1)
          tint.g*=1-.7*age
          tint.multiplyScalar(2.2*(1-age))
        }else{
          matrix.rotation.set(p.spin*s,s*p.spin*.7,p.spin*(s+.5))
          matrix.scale.set(p.width,p.length,.004).multiplyScalar(Math.min(1,4*(1-age)))
        }
        matrix.updateMatrix()
        mesh.setMatrixAt(mesh.count,matrix.matrix)
        mesh.setColorAt(mesh.count++,tint)
      }
    }
    for(const mesh of [sparks,chips]){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
    }
  }
  function clear(){
    for(const plate of plates)plate.restore()
    plates.clear()
    chips.visible=sparks.visible=false
    for(const b of bursts){
      b.start=-Infinity
      b.puff.visible=b.flash.visible=false
    }
  }
  return {impact,animate,clear}
}

export function makeEffects(world){
  const {impact,animate:scatter,clear:resetHits}=particles(world)
  let slot=0
  const brassPool=[]
  for(let i=0;i<12;i++){
    const mesh=group(world)
    rod(mesh,brass,0,0,0,.006,.034,'y',12)
    rod(mesh,brass,0,-.015,0,.007,.002,'y',12)
    rod(mesh,0x211c14,0,.0172,0,.005,.0004,'y',12)
    batch(mesh,false)
    mesh.visible=false
    brassPool.push({mesh,start:-5000,from:new T.Vector3(),v:new T.Vector3()})
  }
  function eject(prop,offset,count,t){
    for(let i=0;i<count;i++){
      const piece=brassPool[slot++%brassPool.length]
      piece.start=t
      piece.from.copy(offset).applyQuaternion(prop.quaternion).add(prop.position)
      piece.v.set(.36+Math.random()*.54,count===1?.27:1.55+Math.random()*.6,-.3+Math.random()*.53)
      piece.v.applyQuaternion(prop.quaternion)
    }
  }
  function animate(t){
    scatter(t)
    for(const {mesh,start,from,v} of brassPool){
      const seconds=(t-start)/1000
      mesh.visible=seconds>=0 && seconds<.82
      if(!mesh.visible)continue
      mesh.position.copy(from).addScaledVector(v,seconds)
      mesh.position.y-=4.905*seconds*seconds
      if(mesh.position.y<.014){mesh.visible=false;continue}
      mesh.rotation.set(seconds*11,seconds*6,seconds*17)
    }
  }
  const tally=card(world,0,2.13,-4.68,3.8,.72)
  tally.visible=false
  function result(rank,score,record,details){
    tally.visible=true
    tally.paint((c,w,h)=>{
      c.fillStyle='#261e16'
      c.fillRect(0,0,w,h)
      c.strokeStyle='#d3ab64'
      c.lineWidth=7
      c.strokeRect(12,12,w-24,h-24)
      c.textAlign='center'
      c.fillStyle='#f7cb78'
      c.font='bold 59px Georgia'
      c.fillText(rank.toUpperCase()+'   /   '+score+' PTS',w/2,80,w-60)
      c.font='bold 44px Arial'
      c.fillStyle='#f6ead7'
      c.fillText(details+'  •  Session best '+record,w/2,149,w-60)
    })
  }
  return {eject,impact,animate,result,clear(){tally.visible=false;resetHits();for(const p of brassPool)p.start=-5000}}
}
