// An input source may give us actual hand joints, Index curl samples or just
// buttons. Keep the last case visibly identified as an estimate.
const clamp=n=>Math.max(0,Math.min(1,n))
export function validCurls(data){
  return Array.isArray(data) && data.length===5 && data.every(n=>Number.isFinite(n) && n>=0 && n<=1)
}
export function estimateCurls(pad){
  const button=i=>pad?.buttons?.[i]
  const pressure=i=>clamp(button(i)?.value || (button(i)?.pressed?1:button(i)?.touched?.12:0))
  const thumb=Math.max(pressure(4),pressure(5),Math.abs(pad?.axes?.[3]||0),Math.abs(pad?.axes?.[1]||0))
  const grip=pressure(1)
  return [clamp(.17+thumb*.73+(button(3)?.touched?.16:0)),.05+.95*pressure(0),.09+.91*grip,.13+.87*grip,.17+.83*grip]
}
export function indexFeed(){
  let source,data,at=-Infinity
  return {
    start(){
      if(location.hostname!=='127.0.0.1' || !new URLSearchParams(location.search).has('index'))return
      source=new EventSource('/index-curls')
      source.onmessage=e=>{
        try{data=JSON.parse(e.data);at=performance.now()}catch{data=null}
      }
      source.onerror=()=>{source?.close();data=null}
    },
    read(side,t){
      const samples=data?.[side]
      return t-at<250 && validCurls(samples)?samples:null
    },
    stop(){source?.close();source=data=null}
  }
}
