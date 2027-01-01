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

// The crank turns about its local X axis. Its grip starts 13 cm above the hub.
export function crankAngle(point,held,angle,attached) {
  if(!held || !point) return null
  const distance=Math.hypot(point.y,point.z)
  if(distance<.045 || distance>.27 || Math.abs(point.x-.055)>.16) return null
  const gap=Math.hypot(point.y-.13*Math.cos(angle),point.z-.13*Math.sin(angle))
  if(!attached && gap>.11) return null
  return Math.atan2(point.z,point.y)
}
