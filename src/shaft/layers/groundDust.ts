// Sparse 20 cm cells shared by both tools. Only touched floor consumes memory.
// Integrate along the stroke too, so a fast swipe cannot skip strips at low FPS.
export function groundDust(){
  const removed=new Map<number,number>()
  const key=(x:number,z:number)=>x*65536+z
  let lastX=NaN,lastZ=NaN
  function brush(x:number,z:number,amount:number){
    const ix=Math.round(x*5),iz=Math.round(z*5)
    let available=0,weight=0
    for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
      const r2=(i*.2-x)**2+(j*.2-z)**2
      if(r2>.16)continue
      const id=key(i,j),used=removed.get(id)??0
      const influence=Math.min(1,(.16-r2)/.09)
      if(r2<.0625){
        available+=(1-used)*influence
        weight+=influence
      }
      removed.set(id,Math.min(1,used+amount*influence))
    }
    return available/weight
  }
  return {
    reset(){removed.clear();lastX=lastZ=NaN},
    stop(){lastX=lastZ=NaN},
    disturb(x:number,z:number,seconds:number,rate:number){
      const distance=Math.hypot(x-lastX,z-lastZ)
      const steps=distance<1.5?Math.max(1,Math.ceil(distance/.12)):1
      let level=0
      for(let i=1;i<=steps;i++){
        const t=i/steps
        level+=brush(i===steps?x:lastX+(x-lastX)*t,i===steps?z:lastZ+(z-lastZ)*t,seconds*rate/steps)
      }
      lastX=x;lastZ=z
      return level/steps
    },
  }
}
