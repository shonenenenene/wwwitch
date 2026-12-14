import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { repairShedSite as shed, shedFront as front } from '../repairYard.ts'

const iron = 0x38423e, charcoal = 0x222b29, zinc = 0xa2a693, rust = 0x965e43
const paint = 0x788c7e, enamel = 0xddd2ae, brass = 0xcf9c56
const back = front + shed.depth
const ceiling = (z: number) => 3.08 - (z-front)*.11

// Folded tin with a longer lip over the entrance. The underside is seen from the bench.
function tinRoof(metal: Batch) {
  const x0 = shed.x-shed.width/2-.23, z0 = front-.42, z1 = back+.24
  const pitch = (shed.width+.46)/22
  const point = (i: number, z: number, rise = 0): XYZ => [x0+i*pitch,ceiling(z)+rise,z]
  metal.quad(point(0,z0),point(22,z0),point(22,z1),point(0,z1),iron)
  for (let i=0;i<22;i++) {
    const strip = (a: number,b: number,ha: number,hb: number,color: number) => {
      metal.quad(point(a,z0,ha),point(a,z1,ha),point(b,z1,hb),point(b,z0,hb),color)
    }
    strip(i,i+.2,.025,.085,0x82928a)
    strip(i+.2,i+.4,.085,.025,iron)
    strip(i+.4,i+1,.025,.025,i===5 || i===18 ? 0x776954 : 0x626e65)
  }
  for (const z of [z0,z1]) metal.box(shed.x,ceiling(z)-.02,z,shed.width+.5,.105,.068,iron)
  for (const i of [0,22]) metal.beam(point(i,z0),point(i,z1),.065,0x697568)
}

function shell({stone,metal}: Pick<Kit, 'stone' | 'metal'>) {
  const {x,z,width,depth,wall,opening} = shed
  const jamb = (width-opening)/2
  const h = ceiling(back)
  const box = metal.box.bind(metal)
  stone.box(x,h/2,back,width,h,wall,0x727769,2)
  stone.box(x,.018,z,width,.032,depth,0x575b50,2)
  for (const s of [-1,1]) {
    const side = x+s*width/2
    const post = x+s*(opening/2+jamb/2)
    stone.box(side,h/2,z,wall,h,depth,paint,2)
    // Close the wedge between the tops of the side sheets and the sloped roof.
    for (const face of [-1,1]) {
      const px = side+face*(wall/2+.004)
      const a: XYZ = [px,h-.05,front], b: XYZ = [px,h-.05,back]
      const c: XYZ = [px,h,back], d: XYZ = [px,ceiling(front),front]
      if (face<0) metal.quad(a,b,c,d,iron)
      else metal.quad(d,c,b,a,iron)
    }
    for (let i=1;i<20;i++) {
      const pz = front+depth*i/20, height = ceiling(pz)
      box(side+s*wall/2,height/2,pz,.047,height,.043,i===16 ? 0x795b45 : 0x616f62)
    }
    for (const pz of [front,z,back]) {
      const height = ceiling(pz)
      box(side,height/2,pz,wall+.076,height,.14,iron)
    }
    box(side,.14,z,wall+.085,.28,depth,0x475149)
    metal.beam([side,ceiling(front)-.08,front-.32],[side,h-.08,back+.16],.105,iron)
    const brace = side-s*.115
    metal.beam([brace,.27,front+.05],[brace,h-.07,z],.062,0x4c554c)
    metal.beam([brace,h-.07,z],[brace,.27,back-.08],.062,0x4c554c)

    stone.box(post,1.51,front,jamb,3.02,wall,0x849082,1.6)
    for (const i of [-1,0,1]) box(post+i*.19,1.49,front-.092,.042,2.95,.049,paint)
    box(post,.14,front,jamb,.28,wall+.08,iron)
    const edge = x+s*(opening/2+.065)
    box(edge,1.5,front,.13,3,.272,iron)
    for (const y of [.5,.78,1.06]) box(edge,y,front-.141,.126,.118,.023,brass)
    metal.beam([edge,2.38,front+.12],[edge,2.91,front+.73],.067,rust)
  }
  for (const pz of [front+.73,shed.bench[1]]) {
    box(x,ceiling(pz)-.055,pz,width,.12,.099,iron)
  }
  box(x,2.78,front,width,.65,wall+.03,iron)
  for (let i=0;i<5;i++) box(x,2.55+i*.097,front-.11,opening,.064,.043,0x6a7569)
  box(x,2.96,front-.17,width+.24,.125,.23,0x785943)
  // Faded open-end spanner on a plate above the rolled-up shutter.
  box(x,2.74,front-.165,1.32,.37,.056,charcoal)
  const mark = (dx: number, dy: number): XYZ => [x+dx,2.74+dy,front-.201]
  metal.beam(mark(-.36,0),mark(.33,0),.051,enamel)
  for (const s of [-1,1]) {
    metal.beam(mark(s*.29,0),mark(s*.39,.105),.043,enamel)
    metal.beam(mark(s*.29,0),mark(s*.39,-.105),.043,enamel)
    for (const t of [-1,1]) metal.beam(mark(s*.38,t*.105),mark(s*.48,t*.105),.043,enamel)
  }

  // Bay 04 reads from -Z: +X is on the viewer's left.
  const plate = x-(opening+jamb)/2
  box(plate,1.837,front-.135,.539,.387,.054,0x5c4336)
  const stroke = (dx: number,dy: number,w: number,h: number) => {
    box(plate+dx,1.837+dy,front-.17,w,h,.019,enamel)
  }
  for (const s of [-1,1]) {
    stroke(.101+s*.065,0,.041,.262)
    stroke(.101,s*.112,.096,.038)
  }
  stroke(-.166,0,.04,.262)
  stroke(-.043,.058,.04,.147)
  stroke(-.106,-.027,.179,.038)
  box(plate,2.22,front-.165,.528,.092,.225,iron)
  box(plate,2.148,front-.18,.338,.064,.121,0xffcf83)

  // Putty-coloured panes on the tree side. A rain pipe runs down the rear corner.
  const side = x+width/2
  box(side+.146,1.8,z,.055,.82,2.4,iron)
  for (let i=-1;i<=1;i++) {
    box(side+.178,1.8,z+i*.77,.027,.68,.707,i===-1 ? 0x92ada1 : 0xa2ad9e)
  }
  box(side+.187,1.39,z,.13,.057,2.49,0x6d6451)
  box(side+.19,1.32,back-.32,.11,2.59,.12,0x787964)
  for (const y of [.34,2.17]) box(side+.159,y,back-.32,.207,.061,.16,iron)
  tinRoof(metal)
}

// Short faceted cylinders facing the open bay. Used for the knobs of the meter.
function dial(metal: Batch,x: number,y: number,z: number,r: number,d: number,color: number) {
  const rim = (i: number,pz: number): XYZ => [x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),pz]
  for (let i=0;i<12;i++) {
    metal.quad(rim(i,z),rim(i+1,z),rim(i+1,z+d),rim(i,z+d),i<6 ? iron : charcoal)
  }
  for (let i=1;i<=9;i+=2) metal.quad(rim(0,z),rim(i+2,z),rim(i+1,z),rim(i,z),color)
}

function workbench({metal,stone}: Pick<Kit, 'metal'|'stone'>) {
  const [x,z,width,depth] = shed.bench
  const box = metal.box.bind(metal)
  const wallZ = back-shed.wall/2
  stone.box(x,.9,z,width,.1,depth,0xae9065,1.3)
  box(x,.804,z,width-.033,.101,depth-.066,iron)
  box(x,.203,z,width-.12,.078,depth-.08,iron)
  for (const s of [-1,1]) {
    const post = x+s*(width/2-.09)
    for (const t of [-1,1]) box(post,.415,z+t*(depth/2-.088),.082,.82,.082,iron)
    box(post,1.672,wallZ-.047,.057,1.69,.074,iron)
    if (s>0) metal.beam([post,1.675,wallZ-.05],[post,1.942,wallZ-.37],.034,iron)

    // Tool cases with a worn lid, folded handle and two clasps.
    const cx = x+s*1.099
    box(cx,.394,z,.838,.303,.471,s>0 ? 0x7d4d39 : 0x647365)
    box(cx,.578,z,.864,.084,.481,0x89795e)
    box(cx,.466,z-.25,.239,.062,.054,charcoal)
    for (const t of [-1,1]) box(cx+t*.298,.534,z-.251,.061,.118,.035,zinc)
  }

  // Peg rail, graduated spanners and a hammer above the vice.
  const board = wallZ-.119
  stone.box(x,1.556,wallZ-.06,width-.25,1.26,.108,0x806a4c,.92)
  for (let i=0;i<10;i++) {
    for (const y of [1.874,2.04]) box(x-.561-i*.111,y,board,.034,.034,.017,0x413928)
  }
  box(x-1.026,1.655,board-.026,1.104,.057,.058,iron)
  for (let i=0;i<4;i++) {
    const u = x-.628-i*.177, end = 1.445-i*.054
    box(u,1.664,board-.087,.049,.043,.115,charcoal)
    metal.beam([u,1.67,board-.106],[u,end,board-.106],.032,zinc)
    for (const s of [-1,1]) {
      metal.beam([u,end,board-.106],[u+s*.058,end-.075,board-.106],.023,zinc)
    }
  }
  box(x-1.423,1.45,board-.081,.057,.447,.06,0xa3734b)
  box(x-1.423,1.72,board-.085,.227,.098,.091,iron)
  box(x-1.174,1.023,z-.064,.326,.146,.328,iron)
  for (const dx of [-.124,.124]) {
    box(x-1.174+dx,1.128,z-.064,.084,.102,.264,paint)
    box(x-1.174+dx,1.188,z-.064,.098,.041,.273,zinc)
  }
  box(x-1.434,1.04,z-.064,.241,.053,.056,zinc)
  metal.beam([x-1.536,.969,z-.148],[x-1.536,1.193,z+.068],.021,zinc)

  // A pair of analogue meters with a test lead running to the motor.
  const meter = x+1.316
  box(meter,1.182,z+.048,.612,.464,.414,0x58685f)
  for (const t of [-1,1]) {
    const u = meter+t*.14
    box(u,1.269,z-.17,.253,.168,.034,charcoal)
    box(u,1.269,z-.193,.209,.118,.017,enamel)
    metal.beam([u,1.21,z-.204],[u+.056*t,1.291,z-.204],.009,iron)
    dial(metal,u,1.068,z-.216,.055,.062,charcoal)
  }
  const lead: XYZ[] = [[meter-.144,1.087,z-.234],[x+.931,.992,z-.299],
    [x+.599,1.132,z-.271],[x+.441,1.346,z-.148],[x+.215,1.185,z-.11]]
  for (let i=1;i<lead.length;i++) metal.beam(lead[i-1],lead[i],.016,rust)
  for (const y of [1.507,1.942]) {
    box(x+1.136,y,wallZ-.242,1.19,.054,.443,iron)
    for (let i=0;i<3;i++) {
      const u = x+.766+i*.366
      box(u,y+.139,wallZ-.272,.312,.224,.32,i===0 ? 0x926649 : 0x657865)
      box(u,y+.132,wallZ-.438,.134,.061,.017,0xccc1a0)
    }
  }

  // Muted work light, kept separate from the route beacons.
  for (const s of [-1,1]) metal.beam([x+s*.632,ceiling(z),z],[x+s*.632,2.462,z],.024,iron)
  box(x,2.458,z,1.665,.118,.37,iron)
  box(x,2.395,z-.056,1.411,.075,.293,0xffdc99)
  metal.quad([x-.705,2.36,z-.21],[x-.705,2.43,z-.21],[x+.705,2.43,z-.21],[x+.705,2.36,z-.21],0xffdea5)
}

export function repairShed(kit: Kit) {
  shell(kit)
  workbench(kit)
}
