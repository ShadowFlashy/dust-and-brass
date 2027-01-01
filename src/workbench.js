import * as T from 'three'
import {group,box,rod,card,batch,rounded,shape} from './art.js'
import {timber,metal} from './surfaces.js'
import {bright,umber,nickel,deep} from './prop-finishes.js'
import {turn,screw} from './contours.js'

// Draw the rubbed leather, maker's stamp and stitches once. The same map
// gives the seams a shallow relief when the player leans over the bench.
function benchMat(frame){
  const c=document.createElement('canvas'),tile=document.createElement('canvas')
  c.width=1536;c.height=1024
  const ink=c.getContext('2d')
  const dye=ink.createRadialGradient(826,420,100,780,512,910)
  dye.addColorStop(0,'#805037')
  dye.addColorStop(.7,'#673c28')
  dye.addColorStop(1,'#48271b')
  ink.fillStyle=dye
  ink.fillRect(0,0,c.width,c.height)
  let seed=594
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  ink.globalCompositeOperation='overlay'
  for(const n of [12,48,192,768,1536]){
    tile.width=n;tile.height=n*2/3
    const g=tile.getContext('2d'),noise=g.createImageData(tile.width,tile.height)
    for(let i=0;i<noise.data.length;i+=4){
      const tone=random()*255
      noise.data[i]=noise.data[i+1]=noise.data[i+2]=tone
      noise.data[i+3]=n<200?31:59
    }
    g.putImageData(noise,0,0)
    ink.drawImage(tile,0,0,c.width,c.height)
  }
  ink.globalCompositeOperation='source-over'
  for(let i=0;i<560;i++){
    const x=random()*c.width,y=random()*c.height
    ink.strokeStyle=i%3?'#ffe9b425':'#200e0950'
    ink.beginPath()
    ink.moveTo(x,y)
    ink.lineTo(x+random()**4*85,y+random()*14-7)
    ink.stroke()
  }
  ink.lineCap='round'
  for(const [inset,width,tint,dash] of [[4,7,'#381c13',[]],[9,2,'#ca8757',[]],
    [16,6,'#341d16',[8,7]],[16,2.1,'#ecbd82',[8,7]],[24,3,'#492719',[]],[27,1.5,'#bd794f',[]]]){
    ink.strokeStyle=tint;ink.lineWidth=width;ink.setLineDash(dash)
    ink.beginPath()
    ink.roundRect(inset,inset,c.width-2*inset,c.height-2*inset,24)
    ink.stroke()
  }
  ink.save()
  ink.translate(365,573)
  ink.font='bold 59px Georgia'
  ink.textAlign='center'
  for(const tint of ['#eead765c','#2b0d07ba']){
    ink.strokeStyle=ink.fillStyle=tint
    ink.lineWidth=4
    for(const r of [99,87]){
      ink.beginPath();ink.arc(0,0,r,0,Math.PI*2);ink.stroke()
    }
    ink.fillText('D&B',0,19)
    for(const y of [-50,48]){
      ink.beginPath()
      ink.moveTo(0,y-18);ink.lineTo(7,y);ink.lineTo(0,y+18);ink.lineTo(-7,y);ink.fill()
      for(const x of [-1,1])ink.fillRect(x*16,y-1,x*27,2)
    }
    ink.translate(-1,-3)
  }
  ink.restore()
  ink.filter='blur(8px)'
  ink.fillStyle='#160b07c7'
  ink.fillRect(233,835,294,95)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const hide=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00085,roughness:.79})
  hide.name='bench-leather'
  rounded(frame,0x391e14,-.335,.9106,-.521,1.086,.0052,.726,.0022)
  shape(frame,new T.PlaneGeometry(1.08,.72),hide,-.335,.9134,-.521).rotation.x=-Math.PI/2
  for(const x of [-.85,.18])for(const z of [-.856,-.186])screw(frame,x,.914,z,.006,'y',x+z,bright)
}

function cartridgeBlock(frame){
  // The six rounds sit in brass-lined wells in an oak block.
  rounded(frame,timber(0xc69b6b),-.608,.924,-.267,.2,.022,.062,.004)
  for(const z of [-.292,-.242])box(frame,umber,-.608,.935,z,.188,.001,.002)
  for(let i=0;i<6;i++){
    const x=-.68+i*.029,z=-.267
    rod(frame,umber,x,.935,z,.0118,.002,'y',24)
    rod(frame,deep,x,.936,z,.0101,.001,'y',24)
    turn(frame,bright,x,.931,z,'y',[[0,.009],[.025,.009],[.026,.008],[.029,.008],[.03,.007]],20)
    turn(frame,nickel,x,.961,z,'y',[[0,.007],[.005,.007],[.009,.006],[.012,.003],[.012,0]],20)
  }
}

// A low bench in front of the player. A fresh squeeze by a grip picks it up.
export function workbench(world,models,mount){
  const desk=group(world)
  const frame=group(desk),iron=metal(0x514537)
  for(const x of [-.83,.112])for(const z of [-.83,-.25]){
    box(frame,timber(0x996c49),x,.434,z,.08,.87,.08)
    box(frame,iron,x,.74,z,.09,.05,.09)
  }
  for(let i=0;i<6;i++)box(frame,timber(i%2?0xe6b184:0xdbaa82),-.355,.878,-.214-i*.134,1.21,.06,.132)
  box(frame,timber(0x936340),-.355,.8,-.211,1.17,.102,.056)
  benchMat(frame)
  cartridgeBlock(frame)
  // Bake a soft contact shadow into a small transparent plane per resting prop.
  function shadow(stand,mode){
    const rifle=mode===3
    const c=document.createElement('canvas')
    c.width=rifle?768:256
    c.height=rifle?230:480
    const ink=c.getContext('2d')
    ink.filter='blur(6px)'
    ink.fillStyle='rgba(12,6,3,.84)'
    ink.shadowColor='rgba(14,6,3,.62)'
    ink.shadowBlur=10
    ink.shadowOffsetX=-6
    ink.shadowOffsetY=10
    if(rifle){
      ink.fillRect(18,62,392,25)
      ink.beginPath()
      ink.moveTo(405,52);ink.lineTo(512,58);ink.lineTo(590,93);ink.lineTo(727,116)
      ink.lineTo(726,191);ink.lineTo(506,97);ink.lineTo(405,96);ink.fill()
    }else{
      const heel=mode===4?410:430
      ink.fillRect(167,81,24,226)
      ink.fillRect(151,259,50,82)
      ink.beginPath()
      ink.moveTo(151,328);ink.lineTo(181,348)
      ink.quadraticCurveTo(154,heel-12,79,heel)
      ink.lineTo(79,heel-49)
      ink.quadraticCurveTo(142,heel-45,151,328);ink.fill()
    }
    const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
    const shade=new T.Mesh(new T.PlaneGeometry(rifle?1.15:.238,rifle?.31:.45),mat)
    shade.rotation.x=-Math.PI/2
    shade.position.set(rifle?-.18:-.047,.915-stand.position.y,rifle?.02:-.133)
    shade.raycast=()=>{} // Only the prop and plaque can be selected.
    stand.add(shade)
    return shade
  }
  const spots=[[0,.025,-.32],[4,-.322,-.32],[3,-.17,-.758]]
  const items=spots.map(([mode,x,z])=>{
    const stand=group(desk,x,mode===3?.94:.935,z)
    const display=models[mode].gun.clone()
    display.rotation.z=-Math.PI/2
    display.position.z=-.048
    if(mode===3)display.rotation.y=Math.PI/2
    stand.add(display)
    const labelZ=mode===3?.123:.116
    rounded(frame,umber,x,.9158,z+labelZ,.255,.0048,.052,.002)
    for(const side of [-1,1])screw(frame,x+side*.115,.919,z+labelZ,.004,'y',side*.43,bright)
    const label=card(stand,0,.9185-stand.position.y,labelZ,.251,.049,(ctx,w,h)=>{
      const stain=ctx.createLinearGradient(0,0,0,h)
      stain.addColorStop(0,'#4e372a')
      stain.addColorStop(1,'#21160f')
      ctx.fillStyle=stain
      ctx.fillRect(0,0,w,h)
      ctx.strokeStyle='#c3985e'
      ctx.lineWidth=6
      ctx.strokeRect(9,9,w-18,h-18)
      ctx.font='bold 104px Georgia'
      ctx.textAlign='center'
      ctx.fillStyle='#f4d8a0'
      ctx.fillText(['TOP BREAK','','','LEVER RIFLE','SIDE GATE'][mode],w/2,h*.69,w*.82)
    })
    label.rotation.x=-Math.PI/2
    label.material.map.anisotropy=4
    return {stand,display,mode,shade:shadow(stand,mode)}
  })
  batch(frame,false)
  const wasHeld={left:true,right:true}
  function select(point,held,current,side){
    const fresh=held && !wasHeld[side]
    wasHeld[side]=held
    if(!fresh)return -1
    const handle=new T.Vector3(-.082,-.011,.166).applyQuaternion(mount.rig.quaternion).add(mount.rig.position)
    if(current!==2 && point.distanceTo(handle)<.092)return 2
    for(const item of items){
      if(point.distanceTo(item.stand.position)<.141)return current===item.mode || ((current===1 || current===5) && item.mode===0)?-2:item.mode
    }
    return -1
  }
  function show(vr,current){
    desk.visible=vr
    for(const {mode,display,shade} of items)shade.visible=display.visible=mode!==current && !((current===1 || current===5) && mode===0)
  }
  function pointed(raycaster){
    for(const {mode,stand} of items)if(raycaster.intersectObject(stand,true).length)return mode
    return raycaster.intersectObject(mount.rig,true).length?2:-1
  }
  return {show,select,pointed}
}

// A magazine has to leave the feed before a new one can enter it.
export function magazineControls(mount){
  const {rig,magazine,spare,ring,rack}=mount
  let pulling=false,holding=false,release=false,swapAt=-1000,inserted=true,lastCount=12
  const local=new T.Vector3(),start=new T.Vector3()
  function reset(){
    pulling=holding=release=false
    swapAt=-1000
    inserted=true
    lastCount=12
    magazine.root.position.y=.103
  }
  function show(round,vr,t){
    const enabled=round.mode===2 && round.free
    spare.root.visible=rack.visible=enabled && vr
    if(!holding){
      spare.root.position.copy(rack.position)
      spare.root.quaternion.identity()
    }
    const amount=round.mode!==2?12:round.free?round.ammo:12-round.shots.length
    magazine.root.visible=round.mode!==2 || round.magazine
    if(!vr && enabled){
      // Animate the two key presses. In VR the controller supplies this pose.
      if(inserted!==round.magazine){
        inserted=round.magazine
        swapAt=t
      }
      const lift=T.MathUtils.smoothstep(t-swapAt,0,245)
      magazine.root.position.y=.103+.126*(inserted?1-lift:lift)
      magazine.root.visible=inserted || lift<1
      if(inserted)lastCount=amount
      magazine.count(lastCount)
    }else magazine.count(amount)
    ring.visible=enabled && round.needsStick
    ring.position.y=round.magazine?.364:.162
  }
  function track(round,grip,down,change){
    if(!round.free)return ''
    if(!down || !grip.visible){
      holding=pulling=release=false
      magazine.root.position.y=round.releasing?.124:.103
    }
    local.copy(grip.position).sub(rig.position).applyQuaternion(rig.quaternion.clone().invert())
    const near=Math.hypot(local.x,local.z+.041)<.094
    if(down && !release && grip.visible){
      if(round.magazine && round.needsStick){
        if(!pulling && near && local.y>.16 && local.y<.46){
          pulling=true
          start.copy(local)
        }
        if(pulling){
          const lift=Math.max(0,local.y-start.y)
          magazine.root.position.y=(round.releasing?.124:.103)+lift
          if(lift>.102){
            pulling=false
            release=true
            change()
          }
          return 'Lift the magazine straight up'
        }
      }else if(!round.magazine){
        const dist=grip.position.distanceTo(rack.position.clone().add(new T.Vector3(0,.14,0)))
        if(dist<.157)holding=true
        if(holding){
          spare.root.position.copy(grip.position)
          spare.root.quaternion.copy(rig.quaternion)
          spare.root.translateY(-.13)
          if(near && local.y>.155 && local.y<.364){
            holding=false
            release=true
            change()
          }
          return 'Seat the stick in the brass feed'
        }
      }
    }
    if(!round.magazine)return 'Release, then grip the spare on the right'
    if(round.needsStick)return 'Grip the stick and lift it out'
    return ''
  }
  return {reset,show,track}
}
