import test from 'node:test'
import assert from 'node:assert/strict'
import {Round,radiusOnPlate,step} from '../src/rules.js'
import {readPad,ThumbPad,crankAngle,dialAngle,ThumbMotion} from '../src/controls.js'

test('partial thumb travel moves the hammer but cannot fire',()=>{
  const r=new Round()
  r.thumb(.36,100)
  assert.equal(r.hammer,.5)
  assert.equal(r.pull(0,200),'dry')
  assert.equal(r.errors,1)
  assert.equal(r.shots.length,0)
})
test('sandbox can reload partway and cannot fire with the cylinder open',()=>{
  const r=new Round(0,true)
  assert.equal(r.openCylinder(),false)
  r.thumb(1,0);r.thumb(0,0);r.pull(0,10)
  assert.ok(r.openCylinder())
  assert.ok(!r.thumb(1,11))
  assert.equal(r.pull(0,12),undefined)
  assert.ok(r.load())
  assert.equal(r.score,15)
  assert.equal(r.shots.length,0)
  for(let i=0;i<6;i++){r.thumb(1,12);r.thumb(0,13);r.pull(1,14)}
  assert.ok(r.empty && !r.done)
  assert.equal(r.pull(1,15),undefined)
  assert.equal(r.hits,7)
})
test('Quick shot and Gatling block when empty',()=>{
  const q=new Round(1,true),g=new Round(2,true)
  for(let i=0;i<14;i++){q.pull(1,i);g.pull(1,i)}
  assert.equal(q.hits,6)
  assert.ok(q.empty)
  assert.equal(g.hits,12)
  assert.ok(g.needsStick)
  assert.ok(g.changeStick())
  assert.equal(g.magazine,false)
  assert.equal(g.pull(0,15),undefined)
  assert.ok(g.changeStick())
  assert.equal(g.pull(0,16),15)
  assert.equal(g.ammo,11)
})
test('thumb motion measures angular change only on a sampled stroke',()=>{
  const m=new ThumbMotion(), forward={x:0,y:0,z:-1}, side={x:1,y:0,z:0}
  m.sample(.8,forward,true)
  m.sample(.4,forward,false)
  m.sample(0,forward,false)
  m.sample(.8,side,true)
  assert.equal(m.degrees.length,0)
  m.sample(.3,forward,false)
  m.sample(.8,side,true)
  assert.deepEqual(m.degrees,[90])
  m.sample(.3,forward,false)
  m.sample(.8,{...forward,z:-1.00000000001},true)
  assert.equal(m.degrees[1],0)
})
test('holding the stick cannot automatically re-arm',()=>{
  const r=new Round()
  assert.ok(r.thumb(.72,0))
  assert.equal(r.pull(.5,100),10)
  assert.equal(r.thumb(1,101),false)
  assert.equal(r.pull(0,102),'dry')
  r.thumb(0,103)
  assert.equal(r.thumb(.9,104),true)
  r.thumb(0,105)
  assert.equal(r.pull(.23,106),15)
})
test('quick shot, rim, miss, six rounds and frozen clock',()=>{
  const r=new Round(1)
  for(const d of [0,.24,.99,1,1.01,Infinity])r.pull(d,1000+r.shots.length*120)
  assert.equal(r.hits,4)
  assert.equal(r.score,45)
  assert.equal(r.elapsed(9999),600)
  assert.equal(r.done,true)
  assert.equal(r.pull(0,3000),undefined)
  assert.deepEqual(r.shots.map(s=>s.plate),[3,1,4,2,5,3])
})
test('ray intersection is independent of ray length, ignores backwards rays',()=>{
  const p={x:1,y:2,z:-5,radius:.5},o={x:0,y:0,z:0}
  assert.equal(radiusOnPlate(o,{x:2,y:4,z:-10},p),0)
  assert.equal(radiusOnPlate(o,{x:1.5,y:2,z:-5},p),1)
  for(const z of [0,1]) assert.equal(radiusOnPlate(o,{x:1,y:2,z},p),Infinity)
})
test('one continuous revolution in either direction yields ten shots',()=>{
  for(const direction of [1,-1]){
    const r=new Round(2,true)
    for(let i=0;i<=60;i++){
      const a=i*direction*step/6
      r.crank(Math.atan2(Math.sin(a),Math.cos(a)),i,()=>r.pull(0,i))
    }
    assert.equal(r.hits,10)
    assert.equal(r.score,150)
  }
})
test('boundary crossing, wobble, release and lost tracking cannot create a shot',()=>{
  const r=new Round(2)
  for(const a of [3.1,-3.1,3.1,-3.1,3.1,null,.1,.6,.1,3.1])r.crank(a,0,()=>assert.fail())
})
test('controller mapping supports stick, pad, A and absent gamepad',()=>{
  assert.equal(readPad().trigger,false)
  assert.equal(readPad({axes:[0,0,0,.8]}).pull,.8)
  assert.equal(readPad({axes:[0,.9]}).pull,.9)
  assert.equal(readPad({buttons:[{pressed:true},{value:.9},,,{pressed:true}]}).pull,1)
})
test('grab requires proximity, grip and distance from axle',()=>{
  const p={x:.055,y:.13,z:0}
  assert.equal(crankAngle(p,true,0,false),0)
  assert.equal(crankAngle(p,false,0,true),null)
  assert.equal(crankAngle(p,true,Math.PI,false),null)
  assert.equal(crankAngle({...p,y:0},true,0,true),null)
  assert.equal(crankAngle({...p,x:.3},true,0,true),null)
})
import {Challenge} from '../src/challenges.js'
import {LeverCycle,HandOff} from '../src/controls.js'
import {FanSweep,DoublePull,revolverPlay} from '../src/revolver-input.js'
test('a gate revolver reloads one cartridge per visit',()=>{
 const g=new Round(4,true)
 for(let i=0;i<6;i++){g.thumb(1,1);g.thumb(0,2);g.pull(0,3)}
 assert.ok(g.openCylinder())
 for(let i=0;i<5;i++){g.load();assert.ok(g.open)}
 g.load()
 assert.equal(g.open,false)
 assert.equal(g.shots.length,0)
})
test('lever requires bracing, out and return with the rear hand',()=>{
 const c=new LeverCycle()
 const p=z=>({x:0,y:0,z})
 assert.equal(c.sample(p(0),p(-.34),true),'grip')
 assert.equal(c.sample(p(-.05),p(-.34),true),undefined)
 assert.equal(c.sample(p(-.11),p(-.34),true),'out')
 assert.equal(c.sample(p(-.01),p(-.34),true),'ready')
 assert.equal(c.sample(p(-.11),p(-.34),true),'out')
 assert.equal(c.sample(p(0),p(-.58),true),'slip')
 assert.equal(c.origin,null)
})
test('duel waits for low hand, detects false start and times a valid draw',()=>{
 const d=new Challenge(3,0,()=>.5)
 d.tick(0,false)
 assert.equal(d.phase,'lower')
 d.tick(10,true)
 assert.equal(d.tick(500,false),'False start')
 d.tick(2110,true)
 assert.equal(d.tick(4600,true),'bell')
 assert.equal(d.shot(true,5123),'Won in 523 ms')
 assert.equal(d.attempts,2)
 assert.equal(d.hits,1)
})
test('Tin Rush streak resets and late shots do not count',()=>{
 const t=new Challenge(2,0)
 for(let i=0;i<3;i++)t.shot(true,i)
 assert.equal(t.points,40)
 t.shot(false,10)
 assert.equal(t.streak,0)
 t.shot(true,30001)
 assert.ok(t.finished)
 assert.equal(t.hits,3)
})
test('all six modes share an early reload action and cannot fire during it',()=>{
  for(const mode of [0,1,2,3,4,5]){
    const r=new Round(mode,true)
    assert.equal(r.beginReload(),false)
    r.cocked=true
    r.pull(.1,10)
    r.cocked=true
    r.pull(.1,20)
    assert.ok(r.beginReload())
    assert.equal(r.pull(.1,30),undefined)
    if(mode===2){
      assert.ok(r.changeStick() && !r.magazine)
      assert.ok(r.changeStick() && !r.needsStick && r.ammo===12)
    }else{
      r.load()
      if(mode===4 || mode===3){assert.equal(r.shots.length,1);r.load()}
      assert.equal(r.shots.length,0)
      assert.equal(r.open,false)
    }
    assert.equal(r.score,30)
    assert.equal(new Round(mode).beginReload(),false)
  }
})
import {estimateCurls,validCurls,indexFeed} from '../src/fingers.js'
test('finger data has five separate finite curl values in range',()=>{
  assert.equal(validCurls([0,.1,.4,.7,1]),true)
  for(const sample of [null,[0,1],[0,1,1,1,NaN],[0,1,-1,1,1],[0,0,1.3,1,1]])assert.equal(validCurls(sample),false)
  const open=estimateCurls()
  const pull=estimateCurls({buttons:[{value:.8}]})
  const grip=estimateCurls({buttons:[{value:0},{value:.9}]})
  assert.ok(pull[1]>open[1])
  assert.deepEqual(pull.slice(2),open.slice(2))
  assert.ok(grip.slice(2).every((n,i)=>n>open[i+2]))
  assert.equal(grip[1],open[1])
})
test('Index stream is opt-in, per hand and drops stale samples',()=>{
  let source
  globalThis.EventSource=class{ constructor(){source=this} close(){this.closed=true} }
  globalThis.location={hostname:'shadowflashy.github.io',search:'?index'}
  try{
    const feed=indexFeed()
    feed.start()
    assert.equal(source,undefined)
    location.hostname='127.0.0.1'
    feed.start()
    const right=[.1,.2,.3,.4,.5]
    source.onmessage({data:JSON.stringify({right,left:null})})
    assert.deepEqual(feed.read('right',performance.now()),right)
    assert.equal(feed.read('left',performance.now()),null)
    assert.equal(feed.read('right',performance.now()+251),null)
    feed.stop()
    assert.ok(source.closed)
  } finally{
    delete globalThis.location
    delete globalThis.EventSource
  }
})

test('only moving the support hand cannot cycle the rifle',()=>{
  const lever=new LeverCycle(), rear={x:0,y:0,z:0}
  const front=z=>({x:0,y:0,z})
  assert.equal(lever.sample(rear,front(-.32),true),'grip')
  assert.equal(lever.sample(rear,front(-.21),true),undefined)
  assert.equal(lever.travel,0)
  assert.equal(lever.sample(rear,front(-.32),true),undefined)
  assert.equal(lever.forward,false)
})

test('clockwise dial and hand moving forward at the top agree',()=>{
  const top=dialAngle(0,-1), forward=dialAngle(1,0)
  assert.equal(forward-top,-Math.PI/2)
  assert.equal(forward,crankAngle({x:.055,y:0,z:-.13},true,top,true))
})

test('the comparison excludes any wait before the first shot and stops at six',()=>{
  const r=new Round()
  r.thumb(1,100)
  assert.equal(r.shotSpan(5100),0)
  for(let i=0;i<6;i++){
    const t=5100+800*i
    r.thumb(0,t-100);r.thumb(1,t-50)
    r.pull(0,t)
  }
  assert.equal(r.elapsed(10300),9000)
  assert.equal(r.shotSpan(10300),4000)
})

test('only a fired rifle case can eject, once, on a sufficiently open stroke',()=>{
  const rifle=new Round(3,true)
  assert.equal(rifle.extract(1),false)
  rifle.cocked=true
  rifle.pull(0,100)
  assert.equal(rifle.extract(.48),false)
  assert.equal(rifle.extract(.81),true)
  assert.equal(rifle.extract(1),false)
  assert.equal(rifle.shots.length,1)
})
test('topping up a rifle preserves the chamber and cannot trigger an ejection',()=>{
  const rifle=new Round(3,true)
  rifle.cocked=true
  rifle.pull(0,100)
  rifle.beginReload()
  assert.equal(rifle.extract(1),false)
  rifle.load()
  assert.equal(rifle.extract(1),true)
  rifle.cocked=true
  rifle.pull(1,110)
  rifle.extract(.99)
  rifle.cocked=true
  rifle.beginReload()
  rifle.load()
  assert.equal(rifle.cocked,true)
  assert.equal(rifle.extract(1),false)
})
test('extra trigger modes stay out of Study and Duel',()=>{
  assert.deepEqual([0,1,2,3].map(revolverPlay),[true,false,true,false])
  const study=new Round(0,false)
  assert.equal(study.pull(0,1),'dry')
  assert.equal(study.shots.length,0)
})
test('a long squeeze fires once, releases to rearm and cancels a short pull',()=>{
  const d=new DoublePull()
  assert.equal(d.sample(.52,0),false)
  assert.equal(d.sample(.52,500),false)
  assert.ok(d.travel>.5 && d.travel<.6)
  d.sample(0,600)
  assert.equal(d.travel,0)
  assert.equal(d.sample(1,700),false)
  assert.equal(d.sample(1,884),false)
  assert.equal(d.sample(1,885),true)
  assert.equal(d.sample(1,1500),false)
  assert.equal(d.sample(.3,1600),false)
  assert.equal(d.sample(1,1900),false)
  d.sample(0,2000)
  d.sample(1,2001)
  assert.equal(d.sample(1,2190),true)
})
test('a fan shot needs a full downstroke and a new lift on either side',()=>{
  for(const left of [false,true]){
    const f=new FanSweep()
    const sample=y=>f.sample({x:left?.145:-.145,y,z:.02},1.3+y,left)
    assert.equal(sample(.02),false)
    assert.equal(sample(.16),false)
    assert.equal(sample(.08),false)
    assert.ok(f.travel>0 && f.travel<1)
    assert.equal(sample(.04),true)
    assert.equal(sample(.01),false)
    assert.equal(sample(.10),false)
    assert.equal(sample(.03),false)
    sample(.16)
    assert.equal(sample(.03),true)
  }
})
test('lost tracking, a motionless free hand or a sweep on the wrong side cannot fan',()=>{
  const f=new FanSweep()
  const p=y=>({x:-.15,y,z:.025})
  f.sample(p(.19),1.44)
  assert.equal(f.sample(p(.03),1.44),false)
  f.sample(null,0)
  assert.equal(f.sample(p(.01),1.25),false)
  f.sample(p(.18),1.44,true)
  assert.equal(f.sample(p(.01),1.25,true),false)
})
test('a handoff requires both grips close, then release of the original grip',()=>{
  const h=new HandOff()
  assert.equal(h.sample(.14,false,true,true),false)
  h.sample(.4,true,true,true)
  assert.equal(h.sample(.13,false,true,true),false)
  h.sample(.12,true,true,true)
  assert.equal(h.sample(.12,false,true,false),false)
  assert.equal(h.sample(.13,true,true,true),false)
  assert.equal(h.sample(.13,false,true,true),true)
  assert.equal(h.sample(.13,false,true,true),false)
})

test('Index uses touchpad travel from contact and ignores the stick and face buttons',()=>{
  const stroke=new ThumbPad(),profile=['valve-index']
  const sample=(touched,y)=>readPad({buttons:[{},{},{touched},{},{pressed:true}],axes:[-.8,y,.8,.99]},profile,stroke)
  assert.equal(sample(false,0).pull,0)
  assert.equal(sample(true,.95).pull,0)
  assert.equal(sample(true,.95).switchAxis,.8)
  sample(false,0)
  assert.equal(sample(true,-.45).pull,0)
  assert.equal(sample(true,.05).pull,.5)
  assert.ok(sample(true,.4).pull>=.72)
  assert.equal(sample(true,-.45).pull,1)
  assert.equal(sample(false,0).pull,0)
})

test('Index partial stroke cancels and one uninterrupted touch can arm only one shot',()=>{
  const strip=new ThumbPad(),r=new Round(0)
  const slide=y=>r.thumb(strip.sample(y!==null,y),0)
  slide(-.18)
  slide(.18)
  assert.equal(r.hammer,.5)
  slide(null)
  assert.equal(r.hammer,0)
  slide(-.4)
  assert.ok(slide(.45))
  assert.equal(r.pull(.4,1),10)
  slide(-.4)
  assert.equal(slide(.45),false)
  slide(null)
  slide(-.4)
  assert.ok(slide(.45))
})

test('a contact during a reload cannot lock on return and a missing Index mapping is reported',()=>{
  const strip=new ThumbPad()
  strip.sample(true,-.5)
  strip.interrupt()
  assert.equal(strip.sample(true,.6),0)
  strip.sample(false,0)
  strip.sample(true,-.4)
  assert.ok(strip.sample(true,.5)>=.72)
  const bad=readPad({buttons:[{pressed:true},{}],axes:[]},['valve-index'],strip)
  assert.equal(bad.missing,true)
  assert.equal(bad.pull,0)
})
