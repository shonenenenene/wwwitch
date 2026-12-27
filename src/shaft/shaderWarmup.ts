import type { Material, Object3D } from 'three'

type Schedule=(job:()=>void)=>()=>void
type Renderable=Object3D & {material:Material|Material[];isInstancedMesh?:boolean;isSkinnedMesh?:boolean}
type Compile=(object:Object3D)=>void

function idle(job:()=>void){
  if(typeof requestIdleCallback==='function'){
    const id=requestIdleCallback(job,{timeout:350})
    return ()=>cancelIdleCallback(id)
  }
  const id=setTimeout(job,65)
  return ()=>clearTimeout(id)
}

// One representative mesh per material/primitive variant. Preparing a whole
// world synchronously would move the hitch to the menu. Keep the queue alive
// across pauses, and rewind it only when the GPU has lost its programs.
export function createShaderWarmup(schedule:Schedule=idle){
  const variants=new Set<string>(),objects:Object3D[]=[]
  let index=0,compile:Compile|undefined,cancel:(()=>void)|undefined
  function next(){
    if(!compile || cancel || index>=objects.length)return
    cancel=schedule(()=>{
      cancel=undefined
      if(!compile)return
      const object=objects[index++]
      try{compile(object)}catch(error){console.warn('Shader precompilation skipped',error)}
      next()
    })
  }
  function stop(){
    cancel?.()
    cancel=compile=undefined
  }
  function collect(node:Object3D){
    const object=node as Renderable
    if(!object.material)return
    const list=Array.isArray(object.material)?object.material:[object.material]
    const key=object.type+':'+Number(!!object.isInstancedMesh)+Number(!!object.isSkinnedMesh)+':'+list.map(m=>m.uuid).join(',')
    if(variants.has(key))return
    variants.add(key)
    objects.push(object)
  }
  return {
    add(...roots:Object3D[]){
      for(const root of roots)root.traverse(collect)
      next()
    },
    start(prepare:Compile){compile=prepare;next();return stop},
    reset(){index=0;next()},
    dispose(){stop();objects.length=0;variants.clear()},
  }
}
