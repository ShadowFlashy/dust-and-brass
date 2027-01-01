import * as T from 'three'

// There is no elbow tracker. Estimate the elbow below and outside the
// wrist, and run a continuous set of cloth rings from the cuff towards
// the shoulder. The first rings follow the hand, even in a tight bend.
const sides=24
const lengths=[0,.022,.051,.07,.092,.114,.14,.164,.206,.255,.32,.38,.45,.53,.61,.72,.84,.96,1]
const widths=[.026,.03,.036,.038,.038,.043,.045,.041,.046,.047,.049,.051,.052,.054,.056,.055,.06,.062,.054]
// Fabric grain and folds over a single strip from the cuff to the shoulder.
const weave=new Uint8Array(64*64*4)
for(let i=0;i<64*64;i++){
  const h=224+((i+(i>>6)*3)%4)*7+5*Math.sin(i*i)
  weave.set([h,h,h,255],i*4)
}
const fabric=new T.DataTexture(weave,64,64)
fabric.wrapS=fabric.wrapT=T.RepeatWrapping
fabric.magFilter=T.LinearFilter
fabric.needsUpdate=true
const cloth=new T.MeshStandardMaterial({color:0xffffff,map:fabric,roughness:.9,vertexColors:true,side:T.DoubleSide})
const cuff=new T.Color(0x24303d),shirt=new T.Color(0x485c71),seam=new T.Color(0x665b4c)
const xAxis=new T.Vector3(),yAxis=new T.Vector3(),axis=new T.Vector3(),dir=new T.Vector3()
const w=new T.Vector3(),arm=new T.Vector3(),p=new T.Vector3(),start=new T.Vector3()
const elbow=new T.Vector3(),shoulder=new T.Vector3(),end=new T.Vector3()
const neck=new T.Vector3(0,1.6,0),east=new T.Vector3(1,0,0)
const curve=new T.CatmullRomCurve3([start,arm,elbow,end,shoulder])

export function sleeve(world,side){
  const n=lengths.length*sides
  const g=new T.BufferGeometry(),indices=[]
  const v=new T.BufferAttribute(new Float32Array(3*n),3)
  const tint=new T.BufferAttribute(new Float32Array(3*n),3)
  const offsets=[],uv=[]
  for(let i=0;i<lengths.length;i++){
    for(let j=0;j<sides;j++){
      const a=2*Math.PI*j/sides,k=i*sides+j
      uv.push(5*j/sides,20*lengths[i])
      const next=i*sides+(j+1)%sides
      if(i)indices.push(k-sides,next-sides,k,next-sides,next,k)
      const col=i===3?seam:i<6?cuff:shirt
      const shade=(.89+.08*Math.cos(a*4+i*.52))*(i===7?.55:i===9||i===12||i===15?.77:1)
      tint.setXYZ(k,col.r*shade,col.g*shade,col.b*shade)
      const r=widths[i]*(i<5?1:1+.075*Math.cos(i*2.7+a*2)+.052*Math.sin(a*6+i))
      offsets.push([Math.cos(a)*r,Math.sin(a)*r*(i<4?.81:.95)])
    }
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('position',v);g.setAttribute('color',tint)
  g.setIndex(indices)
  const mesh=new T.Mesh(g,cloth)
  mesh.visible=false
  mesh.frustumCulled=false
  world.add(mesh)
  function follow(hand,head=neck,right=east){
    mesh.visible=hand.visible
    if(!hand.visible)return
    dir.set(0,0,1).applyQuaternion(hand.quaternion)
    xAxis.set(1,0,0).applyQuaternion(hand.quaternion)
    start.copy(hand.position).addScaledVector(dir,.019)
    shoulder.copy(head).addScaledVector(right,side*.18)
    shoulder.x-=right.z*.15
    shoulder.y-=.245
    shoulder.z+=right.x*.15
    // Keep an arm between the hand and the body even during long reaches.
    w.subVectors(shoulder,start)
    const reach=T.MathUtils.clamp(w.length(),.27,.85)
    elbow.copy(start).lerp(shoulder,.52)
    elbow.addScaledVector(right,side*(.143-.105*reach))
    elbow.y-=.265-.19*reach
    arm.copy(start).addScaledVector(dir,.051)
    arm.lerp(elbow,.18)
    arm.addScaledVector(right,side*.013)
    end.copy(shoulder).lerp(elbow,.48)
    end.addScaledVector(right,side*.034)
    end.y-=.024
    for(let i=0;i<lengths.length;i++){
      const t=lengths[i]
      curve.getPoint(t,p)
      curve.getTangent(t,axis)
      // Transport a stable cross-section around the elbow.
      yAxis.crossVectors(axis,xAxis).normalize()
      xAxis.crossVectors(yAxis,axis).normalize()
      for(let j=0;j<sides;j++){
        const k=i*sides+j,[x,y]=offsets[k]
        v.setXYZ(k,p.x+x*xAxis.x+y*yAxis.x,p.y+x*xAxis.y+y*yAxis.y,p.z+x*xAxis.z+y*yAxis.z)
      }
    }
    v.needsUpdate=true
    g.computeVertexNormals()
  }
  return {follow,hide(){mesh.visible=false}}
}
