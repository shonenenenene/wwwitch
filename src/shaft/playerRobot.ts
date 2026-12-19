import { Group, Vector3, type Material } from 'three'
import { Batch, type XYZ } from './batch.ts'
import { turned, tube } from './forms.ts'
import { type Player } from './motion.ts'
import { ceramic, claw, forearm, graphite, joint, shell, steel, upperArm, wrist } from './robotManipulator.ts'

const cyan=0x94eee6
const down=new Vector3(0,-1,0)

function torso(m:Batch){
  const hip:XYZ=[0,.908,.098],shoulder:XYZ=[0,1.48,.152]
  turned(m,hip,shoulder,[[-.08,0],[-.04,.156,.096],[.17,.146,.1],[.29,.102,.074],
    [.7,.145,.096],[.91,.191,.116],[1,.154,.095],[1.08,.063,.06]],graphite,12)
  turned(m,hip,shoulder,[[.5,.115,.098],[.64,.173,.132],[.83,.201,.154],
    [.97,.19,.132],[1.053,.089,.092]],shell,16,.22,6.06)
  turned(m,hip,shoulder,[[-.077,.06,.065],[.055,.165,.116],[.144,.161,.112],[.182,.135,.099]],ceramic,12)
  for(let i=0;i<5;i++){
    const t=.205+.059*i
    turned(m,hip,shoulder,[[t,.121,.087],[t+.026,.126,.093],[t+.047,.121,.088]],i===0?joint:steel)
  }
  for(const s of [-1,1]){
    tube(m,[s*.115,1,.038],[s*.14,1.357,.106],.021,joint)
    tube(m,[s*.15,1.443,.141],[s*.245,1.443,.141],.077,joint,.07)
    tube(m,[s*.07,.914,.097],[s*.133,.914,.097],.074,joint)
  }
  tube(m,[0,1.387,.02],[0,1.387,-.006],.044,graphite,.034,12)
  tube(m,[0,1.387,-.006],[0,1.387,-.009],.02,cyan)
  tube(m,[0,1.493,.141],[0,1.674,.071],.059,joint,.05)
}

function head(m:Batch){
  const a:XYZ=[0,1.573,.041],b:XYZ=[0,1.814,.092]
  turned(m,a,b,[[0,0],[.041,.051,.056],[.24,.081,.09],[.56,.092,.111],
    [.82,.082,.095],[.965,.051,.061],[1,0]],shell,16)
  turned(m,a,b,[[.37,.083,.109],[.44,.093,.118],[.586,.096,.116],[.61,.09,.11]],joint,12,1.63,4.65)
  for(const s of [-1,1]){
    tube(m,[.084*s,1.69,.062],[.102*s,1.69,.062],.044,graphite,.035,12)
    tube(m,[.102*s,1.69,.062],[.105*s,1.69,.062],.026,ceramic)
    m.box(.034*s,1.695,-.042,.033,.009,.014,cyan)
  }
}

function leg(m:Batch,shin:boolean){
  const a:XYZ=[0,0,0],b:XYZ=[0,-.415,0]
  tube(m,a,b,.049,joint,.039,9)
  turned(m,a,b,shin?
    [[.11,.048],[.19,.071,.075],[.35,.067,.077],[.81,.048],[.88,.038]]:
    [[.09,.064],[.21,.087,.095],[.54,.08,.086],[.84,.065],[.92,.052]],
    shell,12,-2.5,2.5)
  for(const s of [-1,1])tube(m,[.04*s,-.06,.039],[.028*s,-.39,.026],.012,steel)
  if(shin){
    tube(m,[-.068,0,0],[.068,0,0],.064,graphite,.064,12)
    tube(m,[0,0,-.032],[0,0,-.081],.069,ceramic,.049,9)
  }
}

function shoe(m:Batch){
  tube(m,[-.053,0,0],[.053,0,0],.049,joint)
  const a:XYZ=[0,-.094,-.067],b:XYZ=[0,.019,-.067]
  turned(m,a,b,[[0,0],[0,.068,.142],[.29,.07,.143],[.72,.059,.095],[1,.041,.067],[1,0]],joint,10)
  turned(m,a,b,[[.28,.071,.147],[.56,.068,.141],[.83,.053,.085]],ceramic,10,1.09,5.19)
  turned(m,a,b,[[.4,.071,.149],[.57,.069,.145]],steel,8,2.53,3.75)
}

export function playerRobot(material:Material){
  const root=new Group()
  root.name='PlayerRobot';root.visible=false
  const part=(name:string,make:(m:Batch)=>void,parent=root)=>{
    const g=new Group(),batch=new Batch()
    g.name=name;make(batch);batch.attach(g,material);parent.add(g)
    return g
  }
  const chest=part('Torso',torso)
  const skull=part('Head',head)
  const limbs=[-1,1].map(s=>{
    const side=s<0?'Left':'Right'
    const thigh=part(side+'Thigh',m=>leg(m,false))
    thigh.position.set(s*.109,.914,.097)
    const shin=part(side+'Shin',m=>leg(m,true))
    const foot=part(side+'Foot',shoe)
    const arm=new Group()
    arm.name=side+'Arm';root.add(arm)
    const upper=part(side+'UpperArm',upperArm,arm)
    arm.position.set(s*.238,1.443,.141)
    const lower=part(side+'Forearm',forearm,arm)
    lower.position.set(s*.026,-.32,.014)
    lower.scale.y=.82
    upper.position.copy(lower.position)
    upper.scale.y=upper.position.length()/.4
    upper.quaternion.setFromUnitVectors(down,upper.position.clone().normalize().negate())
    const hand=part(side+'Hand',m=>claw(m,.83),arm)
    hand.scale.x=-s
    hand.rotation.set(-1.48,-s*.59,0)
    return {s,thigh,shin,foot,arm,lower,hand}
  })
  const delta=new Vector3(),bend=new Vector3()
  function link(link:Group,target:Vector3){
    delta.subVectors(target,link.position)
    link.scale.y=delta.length()/.415
    link.quaternion.setFromUnitVectors(down,delta.normalize())
  }
  function update(p:Player,yaw:number,active:boolean,reduced:boolean,handsBusy:boolean,firstPerson=true){
    root.visible=active
    if(!active)return
    root.position.set(p.x,p.y,p.z)
    root.rotation.y=yaw
    skull.visible=!firstPerson
    // The view is from the optical sensors, in front of the upper chest.
    // Ease the shoulders back in first person while leaving both feet planted.
    chest.rotation.x=firstPerson?.19:0
    chest.position.z=firstPerson?-.17:0
    const speed=Math.hypot(p.vx,p.vz),walk=reduced || !p.grounded?0:Math.min(1,speed/3.2)
    const phase=p.travel*Math.PI/1.95
    const dx=(p.vx*Math.cos(yaw)-p.vz*Math.sin(yaw))/Math.max(.1,speed)
    const dz=(p.vz*Math.cos(yaw)+p.vx*Math.sin(yaw))/Math.max(.1,speed)
    for(const {s,thigh,shin,foot,arm,lower,hand} of limbs){
      const step=s*walk*Math.sin(phase),lift=Math.max(0,s*Math.cos(phase))*walk
      foot.position.set(.13*s+.112*step*dx,.094+.108*lift,.052+.276*step*dz)
      foot.rotation.y=-s*.12
      // Two equal links and a forward pole keep the knees bending towards
      // the toes. Both soles return to the deck when the player stops.
      delta.subVectors(foot.position,thigh.position)
      const reach=delta.length()*.5
      delta.normalize()
      bend.set(s*.08,0,-1)
      bend.addScaledVector(delta,-bend.dot(delta)).setLength(Math.sqrt(Math.max(0,.415**2-reach**2)))
      shin.position.lerpVectors(thigh.position,foot.position,.5).add(bend)
      link(thigh,shin.position);link(shin,foot.position)
      arm.visible=!handsBusy
      arm.position.z=firstPerson?.224:.141
      arm.rotation.x=step*.34*dz
      lower.rotation.x=.28-.12*step
      delta.set(0,-.328,0).applyQuaternion(lower.quaternion).add(lower.position)
      hand.position.set(-s*wrist[0],wrist[1],wrist[2]).applyQuaternion(hand.quaternion).negate().add(delta)
    }
  }
  return {root,update}
}
