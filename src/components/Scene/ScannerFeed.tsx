import { useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { aimedQuestYardAction,pickScanTarget } from '../../shaft/robotScanner'
import type { InteractionInput } from '../../shaft/interactionAim'
import type { IntroQuest } from '../../shaft/introQuest'
import { lift, layerAt } from '../../shaft/route'
import type { Player } from '../../shaft/motion'
import type { DarkGear } from '../../shaft/darkGear'

/** One passive DOM bracket. Sampling like a camera tracker avoids both a full-screen overlay
 * of targets and React renders on every animation frame. Invisible UI does zero scene queries. */
export function ScannerFeed({node,player,quest,gear,reduced,inputMode}:{
  node:RefObject<HTMLDivElement|null>;player:Player;quest:IntroQuest;gear:DarkGear;reduced:boolean;inputMode:RefObject<InteractionInput>
}){
  const elapsed=useRef(.2)
  const loss=useRef(0)
  useFrame(({camera,size},dt)=>{
    const el=node.current
    if(!el)return
    if(quest.gridSequence){el.hidden=true;return}
    elapsed.current+=Math.min(.2,dt)
    if(elapsed.current<(reduced?1/24:1/12))return
    elapsed.current=0
    if(!(camera instanceof PerspectiveCamera)){el.hidden=true;return}
    camera.updateWorldMatrix(true,false)
    const s=-camera.position.z
    const layer=player.liftProgress===0&&s<=lift.center?0:layerAt(s,camera.position.y,camera.position.x)
    const aim={yaw:camera.rotation.y,pitch:camera.rotation.x}
    const near=layer===1 && (gear.equipped || gear.prompt.startsWith('E ·')) ? 'flareBag' : aimedQuestYardAction(quest,player,aim,inputMode.current)
    const frame=pickScanTarget(camera,size.width,size.height,player,layer,quest.phase,near,quest.treeSeen)
    if(!frame){
      if(near || reduced || ++loss.current>2)el.hidden=true
      el.dataset.visible='false'
      return
    }
    loss.current=0
    const tracking=el.dataset.target===frame.id && !el.hidden && el.dataset.visible==='true'
    el.dataset.target=frame.id
    el.dataset.scanId=frame.code
    el.dataset.objective=String(frame.objective)
    el.dataset.tracking=String(tracking)
    el.dataset.visible='true'
    el.style.setProperty('--scan-strength',String(frame.strength))
    el.style.transform=`translate3d(${frame.x}px,${frame.y}px,0)`
    el.style.width=frame.w+'px'
    el.style.height=frame.h+'px'
    el.hidden=false
  })
  return null
}
