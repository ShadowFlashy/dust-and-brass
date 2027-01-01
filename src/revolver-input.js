// The extra actions are for free play only. Study and Duel keep their
// original trigger edges so comparisons and reaction times stay meaningful.
export function revolverPlay(stage){return stage===0 || stage===2}

// The simulated double-action pull has both travel and resistance. A
// digital button still takes time to pull through. Relaxing cancels it.
// Completing a stroke consumes it until the trigger is fully released.
export class DoublePull {
  constructor(){this.reset()}
  reset(blocked=false){
    this.start=null
    this.blocked=blocked
    this.travel=0
  }
  sample(force,t){
    if(force<.12){this.reset();return false}
    if(this.blocked)return false
    this.start??=t
    const squeeze=Math.max(0,(force-.12)/.76)
    this.travel=Math.min(1,squeeze,(t-this.start)/185)
    if(this.travel<1)return false
    this.reset(true)
    return true
  }
}

// Track the free hand in a lane BESIDE the virtual hammer. Controllers
// stay apart. Check the real drop too, so just raising the other hand
// or rotating the gun cannot generate a stroke.
export class FanSweep {
  constructor(){this.reset()}
  reset(){
    this.armed=false
    this.travel=0
    this.near=false
  }
  sample(point,height,leftHanded=false){
    const lateral=point && point.x*(leftHanded?1:-1)
    if(!point || lateral<.085 || lateral>.27 || Math.abs(point.z-.025)>.135 ||
       point.y<-.105 || point.y>.315){
      this.reset()
      return false
    }
    this.near=true
    if(point.y>=.15){
      this.armed=true
      this.high=height
      this.travel=0
    }
    if(!this.armed)return false
    this.travel=Math.max(0,Math.min(1,(.15-point.y)/.10,(this.high-height)/.08))
    if(this.travel<1-1e-6)return false
    this.armed=false
    this.travel=0
    return true
  }
}
