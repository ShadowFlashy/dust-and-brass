import test from 'node:test'
import assert from 'node:assert/strict'
import {Round,radiusOnPlate,step} from '../src/rules.js'
import {readPad,crankAngle,ThumbMotion} from '../src/controls.js'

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
test('sandbox quick shot and crank can continue, while study stops after six',()=>{
  for(const mode of [1,2]){
    const r=new Round(mode,true)
    for(let i=0;i<14;i++)r.pull(1,i)
    assert.equal(r.hits,14)
    assert.equal(r.shots.length,2)
    assert.equal(r.done,false)
  }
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
test('one continuous revolution in either direction yields six shots',()=>{
  for(const direction of [1,-1]){
    const r=new Round(2)
    for(let i=0;i<=36;i++){
      const a=i*direction*step/6
      r.crank(Math.atan2(Math.sin(a),Math.cos(a)),i,()=>r.pull(0,i))
    }
    assert.equal(r.hits,6)
    assert.equal(r.score,90)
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
