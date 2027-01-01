import * as T from 'three'
import {group,ball,rod,box,batch,brass,ink} from './art.js'
import {painted,timber,metal} from './surfaces.js'

// A wooden saloon automaton with an arm on a rotating shoulder.
export function outlaw(world){
  const rail=group(world),doll=group(rail,0,.1,-5.61)
  const pivot=group(doll),body=group(pivot),arm=group(pivot,-.285,1.51,0)
  const boot=painted(0x30251e),coat=painted(0x4c3b32),scarf=painted(0x9f281b)
  const denim=painted(0x374358), leather=timber(0xd38f61)
  box(rail,ink,0,.035,-5.61,4.2,.07,.45)
  rod(doll,metal(0x51433b),0,0,0,.42,.13,'y',28)
  for(const s of [-1,1]){
    rod(body,denim,s*.17,.58,0,.113,.92,'y',16,.132).rotation.z=s*.103
    rod(body,boot,s*.205,.28,0,.118,.414,'y',18,.111)
    rod(body,leather,s*.205,.464,0,.127,.046,'y',16)
    ball(body,boot,s*.206,.118,.064,.125,.09,.19,2)
    ball(body,coat,s*.269,1.507,0,.112,.127,.13,2)
  }
  rod(body,coat,0,1.253,0,.254,.595,'y',28,.327).scale.z=.64
  rod(body,boot,0,.988,0,.285,.113,'y',24).scale.z=.69
  box(body,brass,0,.99,.204,.137,.09,.027)
  for(const y of [1.124,1.239,1.354])rod(body,brass,-.017,y,.189,.019,.02,'z',12)
  ball(body,leather,0,1.78,0,.172,.222,.151,3)
  rod(body,boot,0,1.874,0,.388,.034,'y',40).scale.z=.82
  rod(body,coat,0,1.979,0,.199,.204,'y',32,.16)
  rod(body,leather,0,1.913,0,.202,.064,'y',36,.194)
  rod(body,brass,0,1.91,.198,.033,.014,'z',6)
  for(const s of [-1,1]){
    ball(body,0x211c14,s*.067,1.813,.139,.028,.016,.011,1)
    box(body,boot,s*.068,1.846,.137,.09,.018,.02).rotation.z=s*.14
  }
  ball(body,scarf,0,1.69,.041,.191,.105,.15,2)
  rod(body,scarf,0,1.591,.155,.01,.21,'y',3,.161)
  rod(body,coat,.342,1.313,0,.09,.42).rotation.z=.26
  ball(body,boot,.385,1.059,0,.092,.121,.092,2)
  rod(arm,coat,0,-.214,0,.1,.482,'y',18,.119)
  ball(arm,boot,0,-.459,.02,.093,.119,.095,2)
  rod(arm,ink,0,-.571,.056,.031,.331,'y',18)
  box(arm,brass,0,-.478,.075,.09,.113,.11)
  const mark=group(pivot,.133,1.432,.207)
  rod(mark,brass,0,0,0,.085,.023,'z',6)
  rod(mark,ink,0,0,.014,.049,.015,'z',20)
  for(const part of [mark,body,arm])batch(part,false)
  const target={x:0,y:1.425,z:-5.41,radius:.35}
  function animate(game,t){
    rail.visible=game.game===3
    if(!rail.visible)return
    target.x=doll.position.x=game.x
    const down=game.phase==='result' && game.last.startsWith('Won')
    pivot.rotation.x=down?-1.38*T.MathUtils.smoothstep(t,game.next-1550,game.next-1150):0
    arm.rotation.x=game.phase==='draw'?-1.6*T.MathUtils.smoothstep(t,game.cue,game.deadline):game.last==='Outdrawn' && game.phase==='result'?-1.6:0
  }
  return {animate,target}
}
