import { WebGLRenderer, type WebGLRendererParameters } from 'three'

// Some mobile compositors stop presenting a WebGL surface after its backing
// store is resized. Keep a single bounded surface across rotations and DPR
// changes. Only the visible lower-left rectangle is cleared and shaded.
export function createRenderer(options:WebGLRendererParameters){
  const renderer=new WebGLRenderer({...options,antialias:false,alpha:false,powerPreference:'high-performance'})
  if(!matchMedia('(pointer: coarse)').matches)return renderer

  const canvas=renderer.domElement
  const side=Math.min(1024,Math.ceil(.86*Math.max(screen.width,screen.height,innerWidth,innerHeight)))
  renderer.setSize(side,side,false)
  Object.assign(canvas.style,{position:'absolute',bottom:'0',left:'0'})
  renderer.setSize=(width,height,updateStyle=true)=>{
    if(!updateStyle || width<=0 || height<=0)return
    const ratio=renderer.getPixelRatio()
    const scale=Math.min(ratio,side/Math.max(width,height))
    const w=Math.ceil(width*scale)/ratio,h=Math.ceil(height*scale)/ratio
    renderer.setViewport(0,0,w,h)
    renderer.setScissor(0,0,w,h)
    renderer.setScissorTest(true)
    canvas.style.width=canvas.style.height=side/scale+'px'
  }
  return renderer
}
