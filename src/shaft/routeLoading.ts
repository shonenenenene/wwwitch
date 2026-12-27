type Stage = { from:number; to:number; build:()=>void }
type Schedule = (run:()=>void)=>()=>void

function idle(run:()=>void){
  if(typeof requestIdleCallback==='function'){
    const id=requestIdleCallback(run,{timeout:1600})
    return ()=>cancelIdleCallback(id)
  }
  const timer=setTimeout(run,350)
  return ()=>clearTimeout(timer)
}

// Movement and the tour can skip stages. Build exactly the missing visible
// groups before drawing, even when idle work has been throttled or paused.
export function prepareRoute(stages:Stage[],schedule:Schedule=idle){
  const pending=new Set(stages)
  function build(stage:Stage){
    stage.build()
    pending.delete(stage)
  }
  let position=0
  let scheduleNext:(()=>void)|undefined
  return {
    ensure(s:number){
      if(!pending.size)return
      position=s
      for(const stage of pending)if(stage.from<=s && s<=stage.to)build(stage)
      scheduleNext?.()
    },
    preload(destination?:number){
      let stopped=false,cancel:(()=>void)|undefined
      function next(){
        if(cancel || stopped)return
        // At the fastest current speed this still gives several seconds
        // before the next visibility boundary. Skip bypassed zones on seeks.
        // While the drone is still in the yard, prepare only the saved area.
        const s=destination??position
        const ahead=destination===undefined?180:0
        for(const stage of pending){
          if(stage.from-s>ahead || stage.to<s)continue
          cancel=schedule(()=>{
            cancel=undefined
            if(stopped)return
            if(pending.has(stage))build(stage)
            next()
          })
          return
        }
      }
      scheduleNext=next
      next()
      return ()=>{
        stopped=true
        scheduleNext=undefined
        cancel?.()
      }
    },
  }
}

export async function loadWithRetry<T>(load:()=>Promise<T>,delay=400):Promise<T>{
  try{return await load()}catch{
    await new Promise(resolve=>setTimeout(resolve,delay))
    return load()
  }
}

async function download(url:string){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),30000)
  try {
    const response=await fetch(url,{signal:controller.signal})
    if(!response.ok)throw Error(`Model ${url} returned ${response.status}`)
    return await response.arrayBuffer()
  } finally {clearTimeout(timer)}
}

// This module must remain independent of Three.js. Download during UI startup,
// parse with GLTFLoader later and let the raw bytes go after the handoff.
export function modelDownloads(request=download){
  const pending=new Map<string,Promise<ArrayBuffer>>()
  const load=(url:string)=>loadWithRetry(()=>request(url))
  return {
    preload(url:string){
      if(pending.has(url))return
      const bytes=load(url)
      pending.set(url,bytes)
      // The scene may never mount, for example when WebGL is unavailable.
      // Keep the rejection on the original promise for the eventual consumer.
      void bytes.catch(()=>{})
    },
    consume(url:string){
      const bytes=pending.get(url)
      pending.delete(url)
      return bytes ?? load(url)
    },
  }
}

export const models=modelDownloads()
