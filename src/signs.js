import * as T from 'three'
import {box,card,group,batch,rod,rounded} from './art.js'
import {timber,metal} from './surfaces.js'
import {games} from './challenges.js'

// Worn painted boards share one stencil. Repaint only when selection changes.
function paintFace(c,w,h,index,state,small){
  const light=state===2
  const grad=c.createLinearGradient(0,0,0,h)
  const tones=[['#514135','#2e231d','#241915'],['#9b5b32','#753921','#4c2418'],['#ffdda0','#e6b066','#bc7e40']][state]
  tones.forEach((v,i)=>grad.addColorStop(i*.5,v))
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  let seed=8141+index
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<800;i++){
    c.fillStyle=i%3?'#230c0815':'#ffd89c14'
    c.fillRect(rand()*w,rand()*h,rand()**3*w*.49,.3+rand()*2.2)
  }
  const gold=light?'#60320f':state?'#ffcd79':'#d7ad71'
  const a=small?1.5:1
  for(const [d,b] of [[11,6],[24,2.1]]){
    c.strokeStyle=gold;c.lineWidth=b*a
    c.beginPath();c.roundRect(d*a,d*a,w-2*d*a,h-2*d*a,10*a);c.stroke()
  }
  for(const x of [44*a,w-44*a])for(const y of [44*a,h-44*a]){
    c.fillStyle='#160f0c';c.beginPath();c.arc(x,y+3,10*a,0,7);c.fill()
    c.fillStyle='#ad7945';c.beginPath();c.arc(x,y,9*a,0,7);c.fill()
    c.fillStyle='#f9d192';c.beginPath();c.arc(x-a,y-3*a,5*a,0,7);c.fill()
  }
  for(const side of [-1,1]){
    c.fillStyle=gold
    const y=h*(small?.74:.735),x=w*(.5+.235*side)
    c.fillRect(x,y-1.6*a,side*.124*w,3.2*a)
    c.save();c.translate(x+side*.127*w,y);c.rotate(Math.PI/4);c.fillRect(-6*a,-6*a,12*a,12*a);c.restore()
  }
  c.textAlign='center'
  c.font='bold '+(small?160:120)+'px Georgia,serif'
  c.shadowColor=light?'#ffe9b6':'#120603';c.shadowOffsetY=5*a
  c.fillStyle=light?'#321c10':'#fff1c8'
  c.fillText(games[index].toUpperCase(),w/2,h*.54,w*.85)
  c.shadowOffsetY=0
  c.font='bold '+(small?95:58)+'px Arial,sans-serif'
  c.fillStyle=light?'#382111':'#ffdaa0'
  c.fillText(['FREE PLAY','6 SHOTS','30 SEC','5 BOUTS'][index],w/2,h*.80,w*.43)
  for(let i=0;i<400;i++){
    c.fillStyle=i%3?'#30190e42':'#e7c19438'
    c.fillRect(rand()*w,rand()*h,rand()**3*23,.5+rand()*2)
  }
}

export function makeSigns(world){
  const rail=group(world)
  const oak=timber(0xd0ad8e),steel=metal(0x555453)
  const y=3.48,z=-7.85,spacing=1.99
  for(const s of [-1,1]){
    box(rail,oak,s*4.11,1.98,z-.16,.16,4.08,.18)
    box(rail,oak,s*3.86,3.68,z-.16,.105,.79,.092).rotation.z=-s*.85
  }
  box(rail,oak,0,3.972,z-.16,8.64,.18,.18)
  const signs=[]
  const tray=group(world,-.62,1.025,-.42)
  tray.rotation.x=-1.05
  const stand=group(tray)
  box(stand,oak,0,0,-.025,.317,.255,.045)
  box(stand,steel,0,0,-.054,.294,.233,.026)
  const post=group(world,-.62,0,-.42)
  rod(post,steel,0,.49,0,.024,.98,'y',14)
  rod(post,steel,0,.028,0,.128,.052,'y',20)
  batch(post,false)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*spacing
    box(rail,oak,x,y,z-.058,1.917,.647,.103)
    for(const s of [-1,1])box(rail,steel,x+s*.68,3.84,z-.055,.053,.27,.046)
    const plate=card(world,x,y,z,1.87,.6)
    const pad=card(tray,(i%2-.5)*.148,(.5-Math.floor(i/2))*.114,.018,.138,.101)
    rounded(stand,metal(0x9b713a),pad.position.x,pad.position.y,.003,.144,.109,.013,.004)
    const key=rounded(tray,steel,pad.position.x,pad.position.y,.011,.139,.102,.013,.003)
    key.castShadow=false
    pad.material.map.anisotropy=4
    plate.material.map.anisotropy=4
    signs.push({plate,pad,key,x,lit:null})
  }
  batch(stand,false)
  batch(rail)
  // Signs can be selected with a ray or physically pressed on the low console.
  function hit(ray){
    if(ray.direction.z>=-.001)return -1
    const t=(z-ray.origin.z)/ray.direction.z
    if(t<0 || Math.abs(ray.origin.y+t*ray.direction.y-y)>.326)return -1
    return signs.findIndex(sign=>Math.abs(ray.origin.x+t*ray.direction.x-sign.x)<.96)
  }
  const padPoint=new T.Vector3()
  let pressed=-1
  function touch(point){
    padPoint.copy(point).sub(tray.position).applyQuaternion(tray.quaternion.clone().invert())
    if(padPoint.z<-.018 || padPoint.z>.065)return -1
    const i=signs.findIndex(sign=>Math.abs(sign.pad.position.x-padPoint.x)<.069 && Math.abs(sign.pad.position.y-padPoint.y)<.055)
    if(i>=0)pressed=i
    return i
  }
  function update(active,hover,vr){
    tray.visible=post.visible=vr
    signs.forEach(({plate,pad,key},i)=>{
      pad.position.z=T.MathUtils.lerp(pad.position.z,i===pressed?.012:.018,.48)
      key.position.z=pad.position.z-.007
      const state=i===hover?2:i===active?1:0
      if(signs[i].lit===state)return
      signs[i].lit=state
      for(const face of [plate,pad]){
        face.paint((c,w,h)=>paintFace(c,w,h,i,state,face===pad))
      }
    })
    pressed=-1
  }
  return {hit,touch,update,z}
}
