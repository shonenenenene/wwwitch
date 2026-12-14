import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { toolCase, yardProps } from '../repairYard.ts'

const iron = 0x45504b, zinc = 0xb9bba5, edge = 0xe2dabc, oil = 0x283532
const oxide = 0xa15138, ochre = 0xd19a50

// Turn each tool as a whole; the joints and the worn paint follow its local axis.
function tool(metal: Batch, x: number, y: number, z: number, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const p = (u: number,v: number,h = 0): XYZ => [x+c*u-s*v,y+h,z+s*u+c*v]
  const part = (u: number,v: number, end: number,offset: number, r: number,h: number,
    tint: number, tip = r) => {
    const corners = [[u,v-r],[u,v+r],[end,offset+tip],[end,offset-tip]]
    const top = corners.map(([a,b]) => p(a,b,h))
    const base = corners.map(([a,b]) => p(a,b))
    metal.quad(top[0],top[1],top[2],top[3],tint)
    for (let i=0;i<4;i++) {
      const j = (i+1)%4
      metal.quad(top[j],top[i],base[i],base[j],i===1 ? iron : oil)
    }
  }
  // Hollow hex sockets and the closed end of the combination wrench.
  const ring = (u: number,r: number,h: number) => {
    const rim = (i: number,k: number,t: number) => p(u+k*r*Math.cos(i*Math.PI/3),k*r*Math.sin(i*Math.PI/3),t)
    for (let i=0;i<6;i++) {
      const j = i+1
      metal.quad(rim(i,1,0),rim(i,1,h),rim(j,1,h),rim(j,1,0),i%3===0 ? iron : 0x788174)
      metal.quad(rim(i,1,h),rim(i,.57,h),rim(j,.57,h),rim(j,1,h),i<3 ? zinc : edge)
      metal.quad(rim(i,.57,0),rim(j,.57,0),rim(j,.57,h),rim(i,.57,h),oil)
    }
  }
  return { metal, p, part, ring }
}

type Tool = ReturnType<typeof tool>

function spanner({ part, ring }: Tool) {
  ring(-.194,.058,.035)
  part(-.154,0,.146,0,.024,.027,zinc)
  part(-.118,0,.09,0,.011,.029,0x737e74)
  part(.115,0,.172,0,.029,.033,zinc,.076)
  for (const s of [-1,1]) {
    part(.168,s*.055,.23,s*.056,.022,.035,edge,.015)
  }
}

function pliers({ part }: Tool) {
  for (const s of [-1,1]) {
    part(-.24,s*.079,-.078,s*.046,.022,.042,oxide,.027)
    part(-.092,s*.05,-.068,s*.041,.03,.046,oil)
    part(-.068,s*.041,0,0,.019,.032,zinc)
    part(.02,s*.021,.137,s*.014,.02,.034,zinc,.009)
  }
  part(-.036,0,.036,0,.04,.044,iron)
  part(-.019,0,.019,0,.019,.052,edge)
}

function screwdriver({ metal, p, part }: Tool) {
  part(-.19,0,-.045,0,.035,.057,ochre,.03)
  part(-.164,0,-.095,0,.009,.059,0x96663f)
  part(-.067,0,-.034,0,.038,.061,oil)
  metal.beam(p(-.04,0,.03),p(.18,0,.011),.011,edge)
  part(.173,0,.206,0,.014,.017,iron,.018)
}

function rag({ metal, p }: Tool) {
  // A twisted shop rag, hem pulled out at one corner.
  const folds = [
    [-.215,-.112,.18,0,0x743e32],[-.172,-.17,.145,.024,0xc17b56],
    [-.14,-.166,.149,.018,0x91523c],[-.062,-.14,.11,.004,0x693d34],
    [.035,-.156,.128,.045,0xa35d42],[.112,-.119,.15,.008,0x764035],
    [.18,-.086,.16,.026,0x92573e],[.221,-.066,.15,0,0],
  ]
  const corner = (i: number,side: number,hem = false) => {
    const [u,a,b,h] = folds[i]
    return p(u+side*.046,(side ? b : a)+(hem ? (side ? .022 : -.021) : 0),hem ? 0 : h)
  }
  for (let i=0;i<folds.length-1;i++) {
    const a=corner(i,0), b=corner(i,1), c=corner(i+1,1), d=corner(i+1,0)
    metal.quad(a,b,c,d,folds[i][4])
    metal.quad(a,d,corner(i+1,0,true),corner(i,0,true),0x6d392e)
    metal.quad(c,b,corner(i,1,true),corner(i+1,1,true),0x7d4738)
  }
}

export function looseTools({ metal }: Kit) {
  const [x,z] = yardProps.boxes
  rag(tool(metal,x-.184,.524,z+.112,-.23))
  pliers(tool(metal,x+.16,.524,z+.12,.41))
  spanner(tool(metal,x+.08,.524,z-.174,-.11))
}

export function cartTools({metal}: Kit) {
  const [u,v] = yardProps.diagnostics
  screwdriver(tool(metal,u-.417,1.001,v-.08,-.42))
  tool(metal,u-.57,1.001,v+.195,.34).ring(0,.044,.069)
}

// Низкий ящик возле тисков. Пол перед верстаком свободен.
export function shopTools({metal}: Kit) {
  const [x,z] = toolCase
  screwdriver(tool(metal,x-.022,.495,z+.094,-.25))
  tool(metal,x-.18,.495,z-.106,.12).ring(0,.054,.072)
  tool(metal,x-.048,.495,z-.138,.18).ring(0,.039,.051)
}
