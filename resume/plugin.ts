import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { renderResume } from './document.ts'

const routes = [
  { path:'/resume/', language:'ru' },
  { path:'/resume/en/', language:'en' },
] as const

function match(url?:string){
  const path=url?.split('?')[0]
  return routes.find(r=>path===r.path || path===r.path.slice(0,-1) || path===r.path+'index.html')
}

function styles(root:string){
  return ['src/styles/fonts.css', 'resume/style.css'].map(file=>readFileSync(resolve(root,file),'utf8')).join('\n')
}

export function resumePlugin():Plugin {
  return {
    name:'static-resume',
    configureServer(server){
      server.middlewares.use((request,response,next)=>{
        const route=match(request.url)
        if(!route)return next()
        response.setHeader('Content-Type','text/html; charset=utf-8')
        response.end(renderResume(route.language,styles(server.config.root)))
      })
    },
    configurePreviewServer(server){
      // Preview otherwise falls through to the game for slashless URLs.
      server.middlewares.use((request,_response,next)=>{
        const route=match(request.url)
        if(route)request.url=route.path+'index.html'
        next()
      })
    },
    generateBundle(){
      const css=styles(this.environment.config.root)
      for(const {path,language} of routes){
        this.emitFile({ type:'asset',fileName:path.slice(1)+'index.html',source:renderResume(language,css) })
      }
    },
  }
}
