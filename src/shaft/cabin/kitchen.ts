import type { CabinMesh } from './model.ts'
import { furniture } from '../home.ts'

const porcelain = 0xdedacc, chrome = 0x949695, dark = 0x222123, knob = 0x933d22

export function kitchen(m: CabinMesh) {
  const b = m.box.bind(m), r = m.rod.bind(m)
  const [x,z,w,d] = furniture.kitchen
  const face=z-d/2
  // Низ и навесная секция. Справа от входящего стоит низкий холодильник.
  b(x,.3725,z,w,.695,d,'birch')
  b(x,.08,face,w,.11,.015,0x48392b)
  for(const cx of [.746,.018]) {
    b(cx,.5,face-.014,.704,.77,.038,'wood',1.17)
    b(cx+.33,.78,face-.05,.025,.048,.022,knob)
  }
  b(.746,.766,face-.035,.7,.009,.009,dark)
  b(-.744,.487,face-.024,.719,.83,.068,0xcacfc7)
  b(-.744,.955,z,.76,.039,d+.16,chrome)
  b(-.744,.853,face-.07,.706,.031,.048,0x8c9185)
  r([-.956,.766,.602],[-.956,.766,.594],.074,0x54733b,14)
  r([-.956,.766,.593],[-.956,.766,.587],.051,0x91aa58,12)
  b(-.691,2.127,1.12,.81,.706,.401,0x6a462a)
  for(const dx of [-1,1]){
    b(-.691+dx*.201,2.135,.907,.397,.68,.038,'birch')
    r([-.69+dx*.039,1.862,.895],[-.69+dx*.039,1.862,.856],.019,knob,8)
  }
  r([-.603,2.48,1.11],[-.603,2.593,1.11],.132,chrome,12,.16)

  // Микроволновка, чайник со стеклянной колбой и отдельная плитка.
  b(-.819,1.132,1.1,.539,.297,.385,porcelain)
  m.panel(-.819,1.135,.904,-.525,.275,'microwave')
  for(const y of [1.173,1.069])r([-.998,y,.906],[-.998,y,.887],.028,porcelain,10)
  r([-.418,.975,.957],[-.418,1.015,.957],.09,dark,12)
  r([-.418,1.015,.957],[-.418,1.217,.957],.082,0x776855,12,.062)
  r([-.418,1.21,.957],[-.418,1.24,.957],.073,dark,12)
  b(-.518,1.13,.919,.022,.192,.035,dark)
  for(const y of [1.05,1.215])b(-.49,y,.919,.081,.024,.036,dark)
  r([-.418,1.019,.957],[-.418,1.037,.957],.085,chrome,12)
  r([-.391,1.039,.882],[-.4,1.195,.897],.007,porcelain,4)
  b(.085,.982,1.031,.368,.067,.346,dark)
  r([.085,1.015,1.034],[.085,1.034,1.034],.142,chrome,14)
  r([.085,1.034,1.034],[.085,1.039,1.034],.127,dark,14)
  r([-.045,.981,.875],[-.045,.981,.832],.023,porcelain,8)
  b(.122,1.126,1.315,.73,.339,.022,'wood',.84)

  // Раковина, подвесной бачок, маленькое зеркало и вытяжка.
  // Проём в столешнице и корпусе: четыре полосы вокруг настоящей чаши.
  const sinkX=.755, sinkZ=.976, halfW=.265, halfD=.195
  const left=sinkX-halfW, right=sinkX+halfW, near=sinkZ-halfD, far=sinkZ+halfD
  function surround(x0:number,x1:number,z0:number,z1:number,y:number,h:number,finish:'birch'|number) {
    b((x0+left)/2,y,(z0+z1)/2,left-x0,h,z1-z0,finish)
    b((right+x1)/2,y,(z0+z1)/2,x1-right,h,z1-z0,finish)
    b(sinkX,y,(z0+near)/2,halfW*2,h,near-z0,finish)
    b(sinkX,y,(far+z1)/2,halfW*2,h,z1-far,finish)
  }
  surround(x-w/2,x+w/2,face,z+d/2,.8075,.175,'birch')
  surround(-.34,1.1,face-.025,z+d/2+.025,.918,.05,chrome)
  const rim=.958, floor=.764
  for(const s of [-1,1]){
    b(sinkX+s*(halfW+.009),.951,sinkZ,.022,.016,.43,0xc0c7ca)
    b(sinkX,.951,sinkZ+s*(halfD+.009),.53,.016,.022,0xd3d9d9)
    const edge=sinkX+s*halfW, base=edge-s*.045
    m.face([edge,rim,near],[edge,rim,far],[base,floor,far-.045],[base,floor,near+.045],
      s===1 ? 0x7d8b94 : 0x52636c)
    const lip=sinkZ+s*halfD, foot=lip-s*.045
    m.face([left,rim,lip],[right,rim,lip],[right-.045,floor,foot],[left+.045,floor,foot],
      s===1 ? 0x61717a : 0x8c979b)
  }
  m.top(sinkX,floor,sinkZ,2*(halfW-.045),2*(halfD-.045),0x526068)
  r([sinkX,floor,sinkZ],[sinkX,floor+.003,sinkZ],.044,chrome,10)
  r([sinkX,floor+.003,sinkZ],[sinkX,floor+.005,sinkZ],.032,dark,10)
  b(.691,1.47,1.207,.318,.305,.237,0x5395ae)
  r([.691,1.619,1.207],[.691,1.7,1.207],.068,0x6e718c,9,.057)
  b(.691,1.348,1.062,.037,.041,.087,porcelain)
  b(.691,1.322,1.024,.033,.059,.034,porcelain)
  b(.691,1.38,1.049,.016,.044,.023,0x243b84)
  r([.711,1.863,1.331],[.711,1.863,1.313],.162,0x402c23,16)
  r([.711,1.863,1.311],[.711,1.863,1.306],.154,0x45504d,16)
  m.face([.866,1.884,1.308],[.556,1.884,1.308],[.692,2.142,1.308],[.73,2.142,1.308],0x45504d)
  r([.79,1.775,1.303],[.636,1.985,1.303],.007,0x778481)
  b(.629,2.233,1.32,.19,.19,.052,porcelain)
  m.panel(.629,2.233,1.288,-.18,.18,'vent')
  b(-.259,1.615,1.31,.298,.078,.05,porcelain)
  for(let i=0;i<4;i++){
    const u=-.36+i*.068
    r([u,1.615,1.29],[u,1.615,1.263],.024,i===0?dark:chrome,8)
    r([u,1.611,1.263],[u+.04,1.214,1.29],.005,i===0?dark:porcelain)
  }
  b(-.149,2.138,1.318,.023,.975,.025,porcelain)
  b(-.149,2.53,1.291,.095,.102,.049,porcelain)
}
