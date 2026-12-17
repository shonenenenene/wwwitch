import { CanvasTexture, DoubleSide, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { Batch } from '../batch.ts'
import { attachPoolPhoto, poolFinish } from './liminalPoolMaterial.ts'
import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { exit, smooth } from '../route.ts'
import { routeAt, swimProfile } from '../poolRoute.ts'

// Ring runs counterclockwise when looking downstream, so the faces show from inside.
const octagon = [[-1,-.68],[-.68,-1],[.68,-1],[1,-.68],[1,.68],[.68,1],[-.68,1],[-1,.68]] as const
const portal = [[-1,-1],[-1,-1],[1,-1],[1,-1],[1,1],[1,1],[-1,1],[-1,1]] as const
const approach=812

function ringAt(s:number, i:number): XYZ {
  const {x,eye,half,rise}=swimProfile(s)
  const blend=smooth(approach,approach+9,s)
  const [u,v]=octagon[i%8]
  const [a,b]=portal[i%8]
  const h=5+(Math.max(v<0 ? 1.7 : .1,rise)-5)*blend
  return [x+(a+(u-a)*blend)*half,eye+(b+(v-b)*blend)*h,-s]
}

export function poolOutlet({stone,metal,white}:Pick<Kit,'stone'|'metal'|'white'>) {
  const breaks=[approach,822,841,864,exit]
  for(let span=0; span<breaks.length-1; span++){
    const start=breaks[span],stop=breaks[span+1]
    const pieces=Math.ceil((stop-start)/4)
    for(let n=0;n<pieces;n++){
      const s=start+(stop-start)*n/pieces,t=start+(stop-start)*(n+1)/pieces
      for(let i=0;i<8;i++){
        if(s>=841 && i>=4 && i<=6) continue // Open ramp: the existing water surface shows overhead.
        const a=ringAt(s,i),b=ringAt(s,i+1),c=ringAt(t,i+1),d=ringAt(t,i)
        const tile=Math.max(.08,Math.hypot(b[0]-a[0],b[1]-a[1])/3.6)
        const tint=i===1 ? 0x7d9392 : i===5 ? 0x526d7d : i===3 || i===7 ? 0x728a8e : 0x617c81
        stone.quad(a,b,c,d,tint,tile,(t-s)/3.6)
        if(n===0 || n%3===0) {
          metal.beam(a,b,.092,0x354c56)
          if(s<841) metal.beam(a,b,.21,0x687c80)
        }
        if(i===2 || i===7) {
          metal.beam(a,d,.093,0x687a80)
          // Rusted pressure headers follow the shoulder rather than the swim lane.
          const side=i===2?1:-1
          const tuck=(p:XYZ,dy:number):XYZ=>[p[0]-side*.16,p[1]+dy,p[2]]
          for(const [dy,col] of [[.35,0x83624e],[.82,0x566d6c]]){
            metal.beam(tuck(a,dy),tuck(d,dy),.112,col)
            if(s<841 && n%2===0)metal.box(...tuck(a,dy),.34,.27,.15,0x465659)
          }
        }
      }
      if(n%2!==0) continue
      const {x,y,width}=routeAt(s)
      for(const side of [-1,1]){
        const u=x+side*(width*.5-.38),h=y+Math.max(s>=841?2.45:1.47,Math.min(3.1,swimProfile(s).rise*.62+1.7))
        metal.box(u,h,-s-.4,.35,.32,1.27,0x293d48)
        metal.box(u-side*.19,h-.07,-s-.4,.065,.16,1.05,s<850 ? 0x8ddbef : 0xb7e5df)
        white.push([u-side*.26,h-.07,-s-.4])
        if(s>=841){
          const flank=u+side*1.35
          for(const ds of [-.65,.65]){
            stone.box(flank,y+2.84,-s+ds,.65,5.5,.48,0x778784,3.8)
            metal.box(flank-side*.32,y+2.70,-s+ds,.08,4.2,.23,0x4b5956)
          }
          metal.beam([flank-side*.04,y+4.0,-s-1.11],[flank-side*.04,y+4.0,-s+1.11],.074,0x87a5a4)
          if(s>865){
            for(let tread=0;tread<5;tread++){
              metal.box(flank-side*.327,y+1.28+tread*.50,-s+.21,.10,.08,.51,0xaab6a7)
            }
          }
        }
      }
    }
  }
}


// A service floodgate, not scenery: the bent plates really clear the aperture.
export function createPoolOutletGate(){
  const root=new Group()
  root.name='outlet-hydraulic'
  const axis=routeAt(approach), x=axis.x, y=axis.y+1.7, half=axis.width*.5
  const seconds={value:0}
  const finish=poolFinish(null,seconds)
  const signal=poolFinish(null,seconds,true)
  const structure=poolFinish(null,seconds)
  const rust=attachPoolPhoto(finish,'pump-metal-photo')
  const hardware=new Batch()
  const leaves:Group[]=[]
  for(const sign of [-1,1]){
    const pocket=new Group()
    const frame=new Batch()
    const u=x+sign*(half+.76)
    // Floodgate guides and their headboxes sit on the wall, clear of the swimming aperture.
    frame.box(u,y,-approach+.27,1.42,12.05,.82,0x697778,4)
    frame.box(u+sign*.45,y,-approach+.76,.48,10.5,.20,0x39464d)
    frame.box(u+sign*3.1,y+4.4,-approach+.61,4.4,1.8,.73,0x7f836b)
    frame.box(u+sign*4.34,y+4.7,-approach+1.02,1.34,1.48,.21,0x424e4a)
    for(let i=0;i<6;i++)frame.box(u+sign*(2.08+i*.26),y+4.75,-approach+1.01,.08,1.01,.08,0x34494c)
    frame.attach(pocket,structure)
    pocket.name=sign<0?'outlet-pocket-left':'outlet-pocket-right'
    root.add(pocket)
    hardware.box(u+sign*3.27,y+7.25,-approach+.35,.25,3.8,.23,0x766146)
    hardware.beam([u+sign*3.27,y+8.97,-approach+.36],
      [u+sign*12.3,y+8.97,-approach+.36],.105,0x8c7457)

    const panel=new Batch()
    // Local origins coincide at the closed seam; rebates mask the gap when pressure is off.
    panel.box(sign*half*.25,0,0,half*.5+.19,10.28,1.03,0x637277,5)
    panel.box(sign*half*.75,0,0,half*.5+.19,10.28,1.03,0x788281,5)
    panel.box(sign*.18,0,.49,.42,10.28,.19,0x384849)
    for(const dy of [-3.44,0,3.44]){
      panel.box(sign*half*.5,dy,.55,half-.33,.34,.19,0x7f8a86)
      panel.box(sign*half*.50,dy+.25,.52,half-.47,.07,.07,0x373f3d)
      for(let i=0;i<7;i++)panel.box(sign*(.97+i*(half-1.6)/7),dy,.676,.13,.16,.07,0xb0a696)
    }
    for(const dy of [-4.54,4.54]) {
      for(let i=0;i<9;i++){
        const px=sign*(.7+1.39*i)
        panel.box(px,dy,.552,.70,.2,.08,i%2?0x9a7745:0x353c3b)
      }
    }
    const group=new Group()
    panel.attach(group,finish)
    group.children[0].name='outlet-shutter'
    group.position.set(x,y,-approach)
    root.add(group)
    leaves.push(group)
  }
  hardware.box(x,y+5.73,-approach+.2,2*half+2.55,.58,.88,0x758482,4)
  hardware.box(x,y-5.22,-approach+.18,2*half+.51,.42,.52,0x3c5457)
  hardware.box(x,y+7.05,-approach+.38,11.8,1.81,.49,0x33474b)
  hardware.attach(root,structure)

  const beacon=new Batch()
  for(const xSign of [-1,1]){
    beacon.box(x+xSign*(half+.85),y+2.06,-approach+.8,.22,1.30,.16,0xffffff)
    beacon.box(x+xSign*5.31,y+6.6,-approach+.65,.28,.30,.15,0xffffff)
  }
  beacon.attach(root,signal)
  root.children.at(-1)!.name='outlet-status'

  let signTexture:CanvasTexture | null=null, signMat:MeshBasicMaterial | null=null
  if(typeof document!=='undefined'){
    const page=document.createElement('canvas')
    page.width=640;page.height=100
    const c=page.getContext('2d')
    if(c){
      c.fillStyle='#192e35';c.fillRect(0,0,640,100)
      c.strokeStyle='#7fa0a3';c.lineWidth=2;c.strokeRect(4,4,632,92)
      c.fillStyle='#d5dfdc';c.font='700 36px monospace';c.textAlign='center'
      c.fillText('ОБВОДНАЯ ГАЛЕРЕЯ',320,42)
      c.fillStyle='#8ba6a5';c.font='600 19px monospace';c.fillText('Б-02  /  УПРАВЛЕНИЕ ИЗ НАСОСНОЙ',320,74)
      for(let i=0;i<180;i++){
        const px=(i*359+121)%640,py=(i*89+13)%100
        c.fillStyle=i%4?'#20343a44':'#81969660';c.fillRect(px,py,i%5+1,1)
      }
      signTexture=new CanvasTexture(page)
      signTexture.colorSpace=SRGBColorSpace;signTexture.minFilter=LinearFilter
      signMat=poolFinish(signTexture,seconds,true)
      signMat.vertexColors=false;signMat.side=DoubleSide
      const sign=new Mesh(new PlaneGeometry(11.45,1.56),signMat)
      sign.position.set(x,y+7.08,-approach+.66)
      root.add(sign)
    }
  }
  root.visible=false
  return {
    root,
    update(time:number,opening:number,s:number,reduced=false){
      root.visible=s>=562 && s<=852
      if(!root.visible)return
      rust.show()
      seconds.value=reduced?0:time
      const travel=smooth(0,1,opening)*(half+.52)
      leaves[0].position.x=x-travel
      leaves[1].position.x=x+travel
      signal.color.setHex(opening>=.98?0xa9eee5:opening>.005?0xf9bd75:0xde8749)
    },
    dispose(){
      root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
      finish.dispose();signal.dispose();structure.dispose();rust.dispose();signMat?.dispose();signTexture?.dispose()
    },
  }
}
