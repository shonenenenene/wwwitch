import type { Page } from './Sheet'

export type PanelRoute = { page: Page; inWorld: boolean; back?: Page }

export function navigatePanel(current:PanelRoute,page:Page):PanelRoute {
  const dossier=page==='resume'||page==='contacts'
  const back=current.page==='desk'&&dossier?'desk'
    :page==='report'&&current.page==='resume'?'resume'
    :dossier?current.back:undefined
  return back?{page,inWorld:current.inWorld,back}:{page,inWorld:current.inWorld}
}
export function previousPanel(current:PanelRoute | null):PanelRoute|null {
  return current?.back?{page:current.back,inWorld:current.inWorld}:null
}
