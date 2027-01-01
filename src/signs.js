import * as T from 'three'
import {box,card,group,batch,rod} from './art.js'
import {timber,metal} from './surfaces.js'
import {games} from './challenges.js'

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
  batch(stand,false)
  batch(post,false)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*spacing
    box(rail,oak,x,y,z-.058,1.917,.647,.103)
    for(const s of [-1,1])box(rail,steel,x+s*.68,3.84,z-.055,.053,.27,.046)
    const plate=card(world,x,y,z,1.87,.6)
    const pad=card(tray,(i%2-.5)*.148,(.5-Math.floor(i/2))*.114,.018,.138,.101)
    box(stand,steel,pad.position.x,pad.position.y,.005,.14,.105,.024).castShadow=false
    signs.push({plate,pad,x,lit:null})
  }
  batch(rail)
  // Signs can be selected with a ray or physically pressed on the low console.
  function hit(ray){
    if(ray.direction.z>=-.001)return -1
    const t=(z-ray.origin.z)/ray.direction.z
    if(t<0 || Math.abs(ray.origin.y+t*ray.direction.y-y)>.326)return -1
    return signs.findIndex(sign=>Math.abs(ray.origin.x+t*ray.direction.x-sign.x)<.96)
  }
  const padPoint=new T.Vector3()
  function touch(point){
    padPoint.copy(point).sub(tray.position).applyQuaternion(tray.quaternion.clone().invert())
    if(padPoint.z<-.018 || padPoint.z>.065)return -1
    return signs.findIndex(sign=>Math.abs(sign.pad.position.x-padPoint.x)<.069 && Math.abs(sign.pad.position.y-padPoint.y)<.055)
  }
  function update(active,hover,vr){
    tray.visible=post.visible=vr
    signs.forEach(({plate,pad},i)=>{
      const state=i===hover?2:i===active?1:0
      if(signs[i].lit===state)return
      signs[i].lit=state
      for(const face of [plate,pad]){
        face.paint((c,w,h)=>{
          c.fillStyle=['#251e19','#614324','#cb9f5d'][state]
          c.fillRect(0,0,w,h)
          c.lineWidth=7
          c.strokeStyle=['#a18e6d','#f6cc82','#ffe3aa'][state]
          c.strokeRect(13,13,w-26,h-26)
          c.textAlign='center'
          c.fillStyle=state===2?'#211812':'#fff0cc'
          const near=face===pad
          c.font='bold '+(near?169:120)+'px Georgia,serif'
          c.fillText(games[i].toUpperCase(),w/2,h*.54,w*.89)
          c.font='bold '+(near?104:62)+'px Arial,sans-serif'
          c.fillStyle=state===2?'#352819':'#e7c68e'
          c.fillText(['FREE PLAY','6 SHOTS','30 SEC','5 BOUTS'][i],w/2,h*.84,w*.86)
        })
      }
    })
  }
  return {hit,touch,update,z}
}
