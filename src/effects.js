import * as T from 'three'
import {group,rod,brass,batch,card} from './art.js'

// Reuse particles so impacts and spent brass stay out of the hit tests.
export function makeEffects(world){
  const sparks=new T.BufferGeometry()
  const positions=new T.Float32BufferAttribute(new Float32Array(60),3)
  sparks.setAttribute('position',positions)
  const light=new T.Points(sparks,new T.PointsMaterial({color:0xffdf88,size:.034,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  light.frustumCulled=false
  world.add(light)
  const centre=new T.Vector3()
  let at=-1000,slot=0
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
  function impact(ray,z,t){
    at=t
    ray.at((z-ray.origin.z)/ray.direction.z,centre)
  }
  function animate(t){
    const s=(t-at)/1000
    light.visible=s>=0 && s<.31
    if(light.visible){
      light.material.opacity=1-s/.31
      for(let i=0;i<positions.count;i++){
        const a=i*2.39,v=1.2+i%4
        positions.setXYZ(i,centre.x+s*v*Math.cos(a),centre.y+s*v*Math.sin(a)-4.9*s*s,centre.z+.06+s*(i%3))
      }
      positions.needsUpdate=true
    }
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
  return {eject,impact,animate,result,clear(){tally.visible=false;at=-1000;for(const p of brassPool)p.start=-5000}}
}
