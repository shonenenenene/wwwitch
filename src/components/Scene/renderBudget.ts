// Resolution applies to the drawing buffer only. HUD, input coordinates,
// physics and the field of view stay in CSS pixels and real time.
const scales=[1,.9,.8]
export function createRenderBudget(){
  let maximum=.86,level=0,seconds=0,frames=0
  function reset(){seconds=frames=0}
  return {
    reset,
    resize(width:number,height:number){
      reset()
      maximum=Math.min(.86,800/height,1536/width)
      return maximum*scales[level]
    },
    step(delta:number){
      if(delta<=0 || delta>.25){reset();return}
      seconds+=delta
      frames++
      const fps=frames/seconds
      if(seconds>=1.6 && fps<27 && level<scales.length-1)level++
      else if(seconds>=5 && fps>50 && level>0)level--
      else {
        if(seconds>=5 || (seconds>=1.6 && fps<=50))reset()
        return
      }
      reset()
      return maximum*scales[level]
    },
  }
}

// Three rebuilds its buffers on restoration. Keep the Canvas and gameplay
// objects mounted during the interruption, including on a background tab.
export function watchContext(canvas:EventTarget,change:(lost:boolean)=>void){
  let lost=false
  const pause=(event:Event)=>{
    event.preventDefault()
    if(lost)return
    lost=true
    change(true)
  }
  const restore=()=>{
    if(!lost)return
    lost=false
    change(false)
  }
  canvas.addEventListener('webglcontextlost',pause)
  canvas.addEventListener('webglcontextrestored',restore)
  return ()=>{
    canvas.removeEventListener('webglcontextlost',pause)
    canvas.removeEventListener('webglcontextrestored',restore)
  }
}
