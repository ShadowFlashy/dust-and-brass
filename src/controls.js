// Translate the WebXR standard gamepad layout into small, testable inputs.
export function readPad(pad) {
  const b=pad?.buttons ?? [], axes=pad?.axes ?? []
  return {
    trigger: !!b[0]?.pressed,
    squeeze: !!b[1]?.pressed || (b[1]?.value ?? 0) > .6,
    pull: Math.max(0,axes[3] ?? 0,axes[1] ?? 0,b[4]?.pressed ? 1 : 0),
    switchAxis: axes[2] ?? axes[0] ?? 0
  }
}

// Viewed from the crank side, screen right is the range's negative Z.
export function dialAngle(x,y){return Math.atan2(-x,-y)}

// The crank turns about its local X axis. Its grip starts 13 cm above the hub.
export function crankAngle(point,held,angle,attached) {
  if(!held || !point) return null
  const distance=Math.hypot(point.y,point.z)
  if(distance<.045 || distance>.27 || Math.abs(point.x-.055)>.16) return null
  const gap=Math.hypot(point.y-.13*Math.cos(angle),point.z-.13*Math.sin(angle))
  if(!attached && gap>.11) return null
  return Math.atan2(point.z,point.y)
}

// Compare two unit directions. A single-frame button press has no
// measurable stroke, so skip it instead of reporting a false zero.
export class ThumbMotion {
  constructor(){ this.start=null; this.degrees=[] }
  sample(amount,direction,locked) {
    if(amount < .2 || !direction) this.start=null
    else if(locked) {
      if(this.start) {
        const a=this.start, b=direction
        const dot=a.x*b.x+a.y*b.y+a.z*b.z
        this.degrees.push(Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI)
      }
      this.start=null
    } else if(!this.start) {
      this.start={x:direction.x,y:direction.y,z:direction.z}
    }
  }
}

// The butt hand closes the distance between controllers, then returns.
// Discard a stroke if the support hand slips or tracking is lost.
export class LeverCycle{
  reset(){this.origin=null;this.travel=0;this.forward=false}
  constructor(){this.reset()}
  sample(rear,front,held){
    if(!held){this.reset();return}
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
    const span=distance(front,rear)
    if(!this.origin){
      if(span<.19 || span>.52)return
      this.origin={x:front.x,y:front.y,z:front.z}
      this.span=span
      this.start={x:rear.x,y:rear.y,z:rear.z}
      this.axis={x:(front.x-rear.x)/span,y:(front.y-rear.y)/span,z:(front.z-rear.z)/span}
      return 'grip'
    }
    if(distance(this.origin,front)>.13){this.reset();return 'slip'}
    const {start,axis}=this
    const push=(rear.x-start.x)*axis.x+(rear.y-start.y)*axis.y+(rear.z-start.z)*axis.z
    // Require motion of the rear hand and a shorter gap. Neither hand
    // moving alone in the wrong direction should complete the stroke.
    this.travel=Math.min(1,Math.max(0,Math.min(push,this.span-span)/.10))
    if(this.travel>=.96 && !this.forward){this.forward=true;return 'out'}
    if(this.forward && this.travel<.25 && push<.025 && this.span-span<.04){this.forward=false;this.travel=0;return 'ready'}
  }
}
