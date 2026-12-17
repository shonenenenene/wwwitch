import { coffee, sachet, tableY, tea } from '../../src/shaft/cabin/labels.ts'
import { workstation, receiver } from './electronics.ts'
import { snacks } from '../../src/shaft/cabin/pantry.ts'
import { deskPhoto } from '../../src/shaft/cabin/prints.ts'
import type { CabinMesh } from './model.ts'
import type { XYZ } from '../../src/shaft/batch.ts'
import { desk, diningChairs, furniture, shelfClock } from '../../src/shaft/home.ts'

const trim = 0xe7e1d1, black = 0x18181a, steel = 0x7d807d

function cot(m:CabinMesh) {
  const b=m.box.bind(m)
  const [x,z,w,d]=furniture.bench
  b(x,.268,z,w,.49,d,'wood')
  b(x,.057,z-d/2,w,.066,.029,0x604027)
  m.cast(x,.542,z,w-.046,.103,d-.02,'cushion',.031,1.42)
  m.rod([x-w/2+.033,.531,z-.373],[x+w/2-.033,.531,z-.373],.006,0x52242c)
  m.cast(x,.986,1.289,w,.24,.086,'leather',.027)
  for(const u of [-.69,0,.69])m.solid([x+u,.312,.561],'pipe(.047,.036,.014,segs=12) | rot(90,0,0)',0x9a8d75)
  for(const s of [-1,1]) {
    b(x+s*(w/2-.022),.365,z,.045,.67,d,'wood')
    b(x+s*(w/2-.022),.632,z,.051,.035,d,0x543828)
  }
  for(const u of [-.69,0,.69])m.rod([x+u,.312,.571],[x+u,.312,.558],.036,black,12)
  b(x,1.836,1.299,1.46,1.41,.066,0x503428)
  m.panel(x,1.836,1.261,-1.426,1.379,'plan',.97)
  // Основные переключатели выступают над щитом.
  for(const u of [-.27,.25])b(x+u,2.053,1.255,.039,.049,.018,0x5b2118)
  const [px,pz,pw,pd]=furniture.printer
  b(px,.424,pz,pw,.79,pd,'wood',.84)
  b(px,.765,pz-.26,.77,.13,.115,0x40281d)
  b(px,.746,pz-.278,.57,.047,.093,trim)
  b(px,.857,pz,pw+.04,.047,pd+.04,0xa36538)
  m.cast(px,1.045,pz,.583,.332,.484,0xd1d2cb,.018)
  b(px,.904,pz-.245,.515,.026,.008,black)
  b(px,1.125,pz-.245,.462,.056,.009,black)
  b(px,1.102,pz-.284,.289,.007,.084,trim)
  for(let i=0;i<8;i++)b(px+.292,1.009,pz+.056+i*.018,.006,.094,.009,steel)
  b(px,1.227,pz,.57,.093,.48,black)
  m.cast(px,1.32,pz+.03,.55,.104,.423,0x272c33,.019)
  b(px-.209,1.39,pz,.123,.078,.297,black)
  b(px+.099,1.41,pz+.023,.232,.009,.256,trim)
  b(px+.086,1.389,pz+.02,.32,.034,.32,0x323542)
  m.cast(px,1.235,pz-.266,.49,.044,.127,0x36393f,.012)
  b(px+.093,1.261,pz-.283,.135,.01,.063,0x859d9c)
  b(px,1.063,pz-.247,.456,.013,.012,steel)
  for(let i=0;i<6;i++)b(px-.16+.035*i,1.261,pz-.285,.018,.012,.02,i===0?0xc55934:i===1?0x479954:steel)
}

// Утренний чай у окна. Часы обращены к креслу инженера.
function teaTable(m:CabinMesh) {
  const [x,z,w,d]=furniture.endTable
  const y=.812
  m.lathe([x,y,z],[[0,-.055],[w*.469,-.055],[w*.49,-.043],[w*.49,-.011],[w*.477,0],[0,0]],'birch',20)
  m.box(x,.392,z,.146,.731,d*.7,'wood')
  // Открытая архивная коробка. Подшивки стоят корешками в проход.
  const b=m.box.bind(m), card=0xb58451, edge=0xd6ac75
  const u=x+.024,v=z-.033
  b(u,y+.006,v,.43,.012,.374,0x714931)
  for(const sign of [-1,1]){
    const end=v+sign*.181
    b(u,y+.135,end,.43,.26,.012,card)
    b(u,y+.265,end,.43,.005,.012,edge)
    // Прорезь для руки между двумя слоями картона.
    const side=u+sign*.209
    b(side,y+.088,v,.012,.174,.35,card)
    b(side,y+.24,v,.012,.05,.35,card)
    for(const dir of [-1,1])b(side,y+.195,v+dir*.116,.012,.04,.118,card)
    b(side,y+.265,v,.012,.005,.35,edge)
    b(side+sign*.007,y+.077,v,.004,.094,.167,0xe2d6b7)
    for(let i=0;i<3;i++)b(side+sign*.01,y+.101-i*.022,v+.014,.002,.006,.106-i*.013,0x675341)
  }
  b(u-.072,y+.132,v+.19,.054,.262,.004,0xc7995b)
  b(u+.064,y+.15,v+.19,.156,.086,.004,0xe4d4af)
  for(let i=0;i<3;i++)b(u+.054,y+.171-i*.018,v+.193,.111-i*.017,.005,.002,0x765943)
  const covers=[0x495c58,0xb08d63,0x86413e,0x3f515e,0xc09a56,0x526653,0x82483d]
  covers.forEach((color,i)=>{
    const at=v+(i-3)*.048, h=.307+[.011,.03,.004,.025,.018,.036,.009][i]
    b(u-.006,y+.012+h/2,at,.361,h,.038,i%2 ? 0xf2e5c9 : 0xe7d9bb)
    for(const sign of [-1,1]) b(u,y+.015+h/2,at+.021*sign,.38,h+.006,.004,color)
    b(u+.19,y+.015+h/2,at,.007,h+.006,.046,color)
    b(u+.194,y+h-.037,at,.003,.071,.032,0xf2ebcf)
    b(u+.196,y+h-.017,at,.002,.007,.024,color)
    b(u-.115+.101*(i%3),y+h+.029,at-.021,.075,.026,.004,color)
    b(u-.115+.101*(i%3),y+h+.031,at-.018,.056,.013,.002,0xeee0bf)
    for(const dz of [-.01,.003])b(u-.003,y+h+.013,at+dz,.349,.002,.002,0xad977a)
  })
  // Рамка стоит на свободном краю столика. Откидная опора смотрит к коробке.
  const photo=deskPhoto, c=Math.cos(photo.yaw), s=Math.sin(photo.yaw)
  const frame=(depth:number,height:number):XYZ=>[photo.x-s*depth,height,photo.z-c*depth]
  m.cast(...frame(.011,photo.y),photo.width+.026,photo.height+.026,.016,0x44332a,.004,1,photo.yaw)
  m.cast(...frame(.003,photo.y),photo.width+.008,photo.height+.008,.003,0xc3ac77,.001,1,photo.yaw)
  m.rod(frame(.02,photo.y+.016),frame(.091,y+.004),.006,0x554937,6)
  const base:XYZ=[x-.177,y,z+.258]
  m.lathe(base,[[0,0],[.071,0],[.076,.023],[.076,.284],[.067,.31],[.05,.322],[.05,.34],[0,.34]],0x46635c,14)
  m.lathe(base,[[0,.326],[.06,.326],[.064,.337],[.064,.397],[.059,.405],[0,.405]],0xb5b6ab,14)
  for(const h of [.019,.273,.337])m.rod([base[0],y+h,base[2]],[base[0],y+h+.012,base[2]],h>.31 ? .066 : .078,0x323631,14)
}

function work(m:CabinMesh){
  const b=m.box.bind(m),r=m.rod.bind(m)
  const {x,z,width:w,depth:d}=desk
  m.cast(x,.784,z,w,.056,d,0x9babb7,.009)
  b(x-w/2+.269,.812,z,.538,.006,d,'oak',.64)
  for(const side of [-1,1]) {
    const sx=x+side*(w/2-.095)
    b(sx,.103,z,.095,.134,d-.11,0x533627)
    b(sx,.054,z,.121,.052,d-.09,0x292826)
  }
  for(const s of [-1,1]) b(x+s*(w/2-.089),.387,z,.056,.758,d-.045,'wood')
  b(x,.489,z-.31,w-.17,.362,.043,'wood',.75)
  teaTable(m)
  workstation(m)
  m.solid([-1.835,.828,-1.497],'sphere(.054,segs=10,rings=6) | scale(.87,1.36,.62)',0x383c40)
  r([-1.835,.851,-1.539],[-1.835,.864,-1.539],.009,black,8)
  m.cable([[-1.835,.834,-1.551],[-1.801,.822,-1.619],[-1.868,.82,-1.691],
    [-2.194,.82,-1.741],[-2.305,.821,-1.926],[-2.333,.822,-2.061],[-2.42,.888,-2.077],[-2.42,.89,-2.052]],.004,black)
  // Раскрытый журнал, ручка и папки.
  b(-2.18,.825,-1.478,.349,.026,.29,0x423626)
  for(const s of [-1,1]){
    m.cast(-2.18+s*.086,.844,-1.478,.166,.019,.283,trim,.006)
    r([-2.18+s*.026,.854,-1.618],[-2.18+s*.026,.854,-1.339],.002,0xb46961)
    for(let i=0;i<8;i++)b(-2.18+s*.086,.855,-1.59+i*.029,.138,.002,.003,steel)
  }
  r([-2.136,.859,-1.397],[-2.054,.859,-1.565],.005,0x284660)
  for(let i=0;i<5;i++){
    const skew=[-.06,.063,0,.02,-.123][i]
    m.cast(-1.203,.835+i*.048,-1.552,.345,.033,.27,trim,.004,1,skew)
    m.cast(-1.213,.856+i*.048,-1.552,.367,.015,.282,i===4?0xb2242b:0x394756,.005,1,skew)
  }
  b(-1.69,.84,-1.831,.32,.044,.2,0x3e2d2b)
  b(-1.69,.872,-1.831,.296,.025,.17,0xe3c4c6)
  // Аппараты на столе и стене используют одну прямую матрицу кнопок.
  const phone=-2.043
  m.cast(phone,.862,-1.937,.228,.094,.212,0xa19e96,.018)
  m.cast(phone,.931,-1.988,.244,.045,.067,0x535756,.018)
  m.top(phone,.911,-1.89,.102,.096,'phone')
  for(const dx of [-.096,.096])m.cast(phone+dx,.914,-1.988,.063,.068,.074,steel,.016)
  m.cast(-1.909,1.024,-2.049,.058,.222,.082,black,.021)
  m.cast(phone,1.014,-2.085,.14,.23,.06,trim,.01)
  m.panel(phone,1.014,-2.052,.102,.096,'phone')
  b(phone,1.093,-2.053,.086,.023,.006,0x6a7267)
  b(phone,1.093,-2.049,.078,.017,.003,0xa5ad95)
  // Окошко домофона и три отдельных регулятора вместо второй трубки на фото.
  b(-2.913,1.687,-2.072,.243,.317,.082,trim)
  b(-2.868,1.767,-2.028,.125,.095,.009,steel)
  m.panel(-2.868,1.767,-2.021,.11,.08,'radio')
  for(const y of [1.587,1.631,1.675]){
    r([-2.843,y,-2.033],[-2.843,y,-2.017],.013,steel,8)
    r([-2.843,y,-2.02],[-2.843,y,-2.014],.011,trim,8)
  }
  // Изогнутая телефонная трубка, витой шнур, табличка под домофоном.
  m.cast(-2.996,1.684,-2.019,.063,.294,.056,trim,.019)
  for(const y of [1.579,1.788])m.cast(-2.996,y,-2.011,.086,.084,.093,trim,.02)
  const coil:XYZ[]=[]
  for(let i=0;i<=72;i++){
    const t=i/72,a=Math.PI*18*t
    coil.push([-2.928-(.064+.008*Math.cos(a))*Math.cos(t*Math.PI),
      1.55-(.226+.008*Math.cos(a))*Math.sin(Math.PI*t),-2.014+Math.sin(a)*.008])
  }
  m.cable(coil,.003,0x483e35)
  b(-2.913,1.351,-2.096,.237,.314,.014,0xd1c7af)
  for(const sign of [-1,1]){
    b(-3.389+sign*.293,1.843,-2.035,.023,.82,.039,0xb98a45)
    b(-3.389,1.843+sign*.41,-2.035,.608,.023,.039,0xb98a45)
  }
  b(-3.389,1.843,-2.075,.599,.822,.057,0x955d31)
  // Паспарту и внутренний багет обрамляют только пейзаж, без косой рамы с фотографии.
  b(-3.389,1.843,-2.042,.561,.794,.015,0xdec99d)
  b(-3.389,1.843,-2.034,.478,.678,.012,0x79502c)
  b(-3.389,1.843,-2.028,.463,.663,.007,0xd1a965)
  m.panel(-3.389,1.843,-2.021,.45,.65,'painting',1.37)
  for(const [u,v] of [[-1.42,2.253],[-1.096,1.713],[-3.423,1.212],[-1.794,1.014]]){
    b(u,v,-2.105,.206,.268,.012,trim)
    for(let i=0;i<9;i++)b(u,v+.077-i*.018,-2.096,.163-i%2*.032,.004,.004,0x8e8674)
  }
  // Полевой измеритель и эмалированная кружка.
  b(-1.297,.92,-1.936,.272,.214,.24,0x535e5b)
  b(-1.297,.965,-1.811,.171,.075,.011,black)
  b(-1.297,.965,-1.804,.133,.05,.004,0x9ca981)
  for(const u of [-1.368,-1.307,-1.246]) b(u,.89,-1.807,.031,.018,.014,steel)
  r([-1.58,.812,-1.972],[-1.58,.928,-1.972],.052,trim,10,.056)
  r([-1.58,.924,-1.972],[-1.58,.932,-1.972],.049,0x302b26,10)
  r([-1.529,.891,-1.972],[-1.506,.891,-1.972],.011,trim)
  r([-1.506,.891,-1.972],[-1.506,.849,-1.972],.011,trim)
  r([-1.506,.849,-1.972],[-1.53,.849,-1.972],.011,trim)
  const [cx,cz]=furniture.chair
  m.lathe([cx,0,cz],[[0,.087],[.062,.087],[.063,.151],[.043,.187],[.04,.302],[.027,.307],[.027,.422],[.106,.439],[.108,.474],[0,.474]],black)
  for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5+.32,dx=Math.sin(a),dz=Math.cos(a)
    const x=cx+dx*.257,z=cz+dz*.257
    r([cx,.137,cz],[x,.088,z],.032,0x33312f,6,.019)
    r([x-.022*dz,.059,z+.022*dx],[x+.022*dz,.059,z-.022*dx],.036,black,8)
  }
  const yaw=.23
  const p=(a:number,y:number,d:number):XYZ=>[cx+Math.cos(yaw)*a+Math.sin(yaw)*d,y,cz-Math.sin(yaw)*a+Math.cos(yaw)*d]
  m.cast(cx,.505,cz,.519,.102,.492,0x2d2927,.038,1,yaw)
  m.cast(...p(0,.852,.222),.497,.566,.106,0x282625,.042,1,yaw)
  m.cast(...p(0,.866,.277),.435,.476,.037,0x383533,.017,1,yaw)
  for(const sign of [-1,1]){
    m.cable([p(sign*.166,.46,.022),p(sign*.251,.475,.034),p(sign*.262,.651,.044),
      p(sign*.257,.685,.081),p(sign*.209,.674,.209)],.018,black)
    m.cast(...p(sign*.252,.694,.033),.07,.043,.245,0x302d28,.017,1,yaw)
    m.cable([p(sign*.114,.457,.113),p(sign*.114,.469,.246),p(sign*.114,.726,.274)],.021,0x333234)
  }
}

function lounge(m:CabinMesh) {
  const b=m.box.bind(m)
  const [x,z,w,d]=furniture.sofa
  b(x,.213,z,w,.378,d,'wood',.83)
  // Подвёрнутая передняя кромка сиденья, без изменения габаритов дивана.
  const length=w-.094, edge=z-d/2+.027, back=z+d/2-.075
  const left=x-length/2, right=x+length/2
  b(x,.453,(edge+.065+back)/2,length,.137,back-edge-.065,0x806444)
  m.face([right,.337,edge],[left,.337,edge],[left,.479,edge],[right,.479,edge],'roseDrop')
  m.face([right,.311,edge+.028],[left,.311,edge+.028],[left,.337,edge],[right,.337,edge],'roseHem')
  m.rod([left,.336,edge],[right,.336,edge],.006,0x754f3c)
  m.face([right,.479,edge],[left,.479,edge],[left,.525,edge+.065],[right,.525,edge+.065],'roseEdge')
  m.face([right,.525,edge+.065],[left,.525,edge+.065],[left,.525,back],[right,.525,back],'roses')
  m.face([x+w/2-.044,.511,1.103],[x-w/2+.044,.511,1.103],[x-w/2+.044,1.122,1.224],[x+w/2-.044,1.122,1.224],'roses')
  m.cast(x,1.119,1.26,w-.092,.066,.099,'roses',.019)
  m.rod([left,.521,1.092],[right,.521,1.092],.008,0x69453b)
  b(x,.086,z-.402,w-.096,.057,.024,0x664630)
  for(const s of [-1,1]){
    m.cast(x+s*(w/2-.023),.375,z,.049,.696,d,'oak',.011,.78)
    m.cast(x+s*(w/2-.023),.727,z,.064,.033,d+.018,0x915529,.014)
    for(const y of [.209,.63])m.rod([x+s*1.104,y,.516],[x+s*1.104,y,.51],.009,steel,6)
  }
  b(x,1.775,1.318,1.818,1.05,.029,0x765034)
  m.panel(x,1.775,1.297,-1.802,1.035,'world',1.14)
  for(const s of [-1,1])for(const v of [1.279,2.273])b(x+s*.88,v,1.291,.019,.018,.009,steel)
  const [u,v,tw,td]=furniture.tv
  m.cast(u,.747,v,tw,.055,td,'wood',.014)
  m.cast(u,.435,v-.011,.422,.073,.265,0x272c2d,.011)
  b(u,.438,v-.147,.262,.015,.013,0x545353)
  for(const [i,tint] of [0x563526,0x9e9a80,0x485256].entries())
    b(u+.301,.508+i*.085,v,.066,.075,.253,tint)
  for(const s of [-1,1]) b(u+s*.387,.396,v,.045,.698,.59,'wood')
  b(u,.378,v,.77,.038,.576,'wood')
  receiver(m)
  b(u,1.948,1.111,.779,.043,.436,'oak')
  for(const s of [-1,1]) m.rod([u+s*.284,1.724,1.31],[u+s*.284,1.948,.967],.018,black)
  // Коробки с кассетами и запасная батарея на полке над телевизором.
  for(let i=0;i<3;i++){
    b(u+.039+i*.012,1.984+i*.03,1.084,.211,.028,.141,[0x485256,0x756449,0x753f31][i])
    b(u+.025+i*.012,1.984+i*.03,1.011,.133,.015,.006,0xb4a68e)
  }
  b(u+.249,2.025,1.151,.141,.111,.125,0x383c3a)
  b(u+.249,2.087,1.151,.141,.013,.125,steel)
  for(const dx of [-.036,.036]) b(u+.249+dx,2.099,1.151,.023,.02,.031,0x79614b)
  const {x:cx,y:cy,z:cz,yaw}=shelfClock
  m.cast(cx,1.978,cz,.247,.017,.081,0x3d413b,.004,1,yaw)
  m.cast(cx,2.003,cz,.206,.035,.044,0xc0b8a8,.005,1,yaw)
  m.cast(cx,cy,cz,.281,.139,.063,0xe4ddca,.009,1,yaw)
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  m.cast(cx-.033*sin,cy,cz-.033*cos,.248,.106,.007,0x1b2b23,.003,1,yaw)
  for(const dx of [-.066,-.025,.016])
    m.cast(cx+cos*dx,cy+.072,cz-sin*dx,.031,.009,.017,steel,.003,1,yaw)
  m.cast(3.564,.796,.805,.066,.028,.212,0x282623,.01,1,-.38)
  for(let i=0;i<5;i++)b(3.59-.012*i,.812,.741+.03*i,.023,.005,.012,i===0?0xc64227:steel)
}

function dining(m:CabinMesh) {
  const b=m.box.bind(m),r=m.rod.bind(m)
  const [x,z,w,d]=furniture.wardrobe
  b(x,1.162,z,w,2.26,d,'birch')
  b(x,.091,z+d/2,w,.108,.031,0x4f3124)
  for(const s of [-1,1]){
    const cx=x+.21*s
    b(cx,1.194,-1.446,.409,2.146,.133,'oak',.83)
    for (const [y,h] of [[.512,.603],[1.54,1.22]]) {
      b(cx,y,-1.372,.346,h,.026,0x875024)
      b(cx,y,-1.352,.281,h-.066,.028,'oak')
    }
    m.lathe([x+s*.051,1.14,-1.374],[[0,0],[.03,0],[.03,.024],[.01,.028],[.01,.044],[.025,.049],[.022,.066],[0,.072]],0xd2984c,10,'-90,0,0')
    m.cable([[x+s*.49,1.228,-1.454],[x+s*.49,1.191,-1.411],[x+s*.49,1.082,-1.408],[x+s*.49,1.061,-1.453]],.008,0xb9975a)
    for(const h of [.367,1.994])r([x+s*.423,h,-1.401],[x+s*.423,h+.078,-1.401],.009,0xb38945,7)
    b(x+s*.633,1.182,-1.486,.408,2.134,.063,'birch')
  }
  b(x,2.309,-1.773,.91,.068,.794,'oak',.8)
  m.cast(x-.64,1.384,-1.441,.278,1.207,.03,0x655b46,.006)
  m.cast(x-.64,1.384,-1.421,.264,1.188,.013,0x596562,.005)
  b(x-.596,2.408,z,.4,.222,.45,0xa49279)
  b(x-.596,2.408,z+.226,.053,.224,.005,0x97795d)
  b(x-.702,2.438,z+.229,.095,.067,.006,0xc7b99d)
  b(x-.596,2.52,z,.053,.004,.451,0x97795d)
  const [tx,tz,tw]=furniture.dining
  m.lathe([tx,tableY,tz],[[0,-.074],[tw*.452,-.074],[tw*.488,-.053],[tw*.494,-.018],[tw*.487,0],[0,0]],'birch',24)
  m.lathe([tx,0,tz],[[0,.026],[.267,.026],[.279,.049],[.273,.071],[.163,.098],[.103,.161],[.107,.194],[.071,.223],[.063,.595],[.091,.661],[.098,.721],[.195,.753],[.194,.783],[0,.783]],0x895630,14)
  // Оставленная на столе эмалированная кружка.
  m.lathe([tx-.122,tableY,tz-.116],[[0,0],[.043,0],[.054,.103],[.049,.103],[.04,.018],[0,.018]],0xbec9c2)
  m.solid([tx-.122,.95,tz-.116],'pipe(.056,.048,.009,segs=12)',0x304353)
  m.cable([[tx-.08,.928,tz-.116],[tx-.046,.931,tz-.116],[tx-.039,.901,tz-.116],[tx-.048,.869,tz-.116],[tx-.08,.87,tz-.116]],.007,trim)
  m.cast(tx+.111,.856,tz+.051,.134,.017,.19,0x464e4e,.004,1,-.23)
  m.cast(tx+.111,.868,tz+.051,.129,.011,.183,0xded1b6,.003,1,-.23)
  // Пачка пакетированного чая, одно саше на столе и жестяная банка с закатным швом.
  m.cast(tea.x,tableY+tea.h/2,tea.z,tea.w,tea.h,tea.d,0x114a3c,.001,1,tea.yaw)
  m.cast(tea.x,tableY+tea.h-.004,tea.z,tea.w+.001,.007,tea.d+.001,0x265748,.001,1,tea.yaw)
  m.cast(sachet.x,tableY+sachet.h/2,sachet.z,sachet.w,sachet.h,sachet.d,0x8e976a,.001,1,sachet.yaw)
  const tin:XYZ=[coffee.x,tableY,coffee.z], {r:radius,h}=coffee
  m.lathe(tin,[[0,.003],[radius,.003],[radius,h-.009],[0,h-.009]],0x951e19,24)
  for(const edge of [0,h-.014])
    m.lathe(tin,[[radius-.002,edge],[radius+.001,edge],[radius+.002,edge+.002],[radius+.001,edge+.005],[radius-.002,edge+.005]],0xbcb7a3,24)
  m.lathe(tin,[[0,h-.01],[radius+.003,h-.01],[radius+.003,h-.002],[radius+.001,h],
    [radius-.003,h],[radius-.005,h-.001],[0,h-.001]],0x292321,24)
  // У пустой пачки TUC шов разошёлся справа. Четыре тонкие стенки
  // оставляют просвет, два несимметричных отворота показывают фольгу.
  for(const p of snacks){
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw),a=p.w/2,d=p.d/2
    const at=(u:number,v:number,h:number):XYZ=>[p.x+u*c+v*s,tableY+h,p.z-u*s+v*c]
    if(p.open){
      for(const h of [0,p.h])
        m.face(at(-a,d,h),at(a,d,h),at(a,-d,h),at(-a,-d,h),p.tint)
      for(const v of [-d,d])
        m.face(at(-a,v,0),at(a,v,0),at(a,v,p.h),at(-a,v,p.h),p.tint,.85)
      m.face(at(a,-d,p.h),at(a,d,p.h),at(a+.026,d-.007,p.h+.011),at(a+.019,-d-.004,p.h+.013),'steel')
      m.face(at(a,-d,0),at(a,d,0),at(a+.013,d+.006,.003),at(a+.028,-d+.002,.005),'steel')
      for(const side of [-1,1]){
        const v=side*d
        m.face(at(a,v,0),at(a,v,p.h),at(a+.007,v+side*.009,p.h-.003),at(a+.011,v+side*.008,.005),p.tint,.74)
      }
    }else m.cast(p.x,tableY+p.h/2,p.z,p.w,p.h,p.d,p.tint,.005,1,p.yaw)
    for(const sign of p.open?[-1]:[-1,1]){
      const tip=sign*(a+.012),h=p.h*.35, inset=p.open?0:.005
      for(const h0 of [inset,p.h-inset]){
        m.face(at(sign*(a-.002),-d+inset,h0),at(sign*(a-.002),d-inset,h0),
          at(tip,d+.002,h),at(tip,-d-.002,h),p.tint)
      }
      m.cast(...at(tip,0,h),.009,.003,p.d+.005,p.tint,.001,.86,p.yaw)
    }
  }
  for(const [u,v,width,depth,yaw] of diningChairs){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const p=(a:number,y:number,d:number):XYZ=>[u+c*a+s*d,y,v-s*a+c*d]
    const beam=(a:XYZ,b:XYZ,size:number)=>r(a,b,size,0x945b32,6)
    for (const sign of [-1,1]) {
      const dx=sign*.174
      beam(p(dx,.039,-.175),p(dx,.431,-.151),.03)
      beam(p(dx,.039,.18),p(dx,.463,.161),.033)
      beam(p(dx,.449,.162),p(dx,.964,.22),.031)
      beam(p(dx,.219,-.162),p(dx,.219,.17),.018)
      beam(p(-.178,.393,sign*.15),p(.178,.393,sign*.15),.026)
    }
    m.cast(u,.441,v,width,.061,depth,'chair',.016,1,yaw)
    m.cast(u,.488,v,width+.005,.066,depth,u<tx?'chair':'linen',.026,1,yaw)
    for(const y of [.744,.907]){
      const z=.165+(y-.45)*.112
      for(const sign of [-1,1]){
        const a=.179*sign,h=z+.013*sign
        m.face(p(-a,y-.039,h),p(a,y-.039,h),p(a,y+.039,h+.009),p(-a,y+.039,h+.009),'oak',.72)
      }
      beam(p(-.18,y+.044,z+.008),p(.18,y+.044,z+.008),.018)
    }
  }
}

export function quarters(m:CabinMesh){
  m.area='cot'
  cot(m)
  m.area='office'
  work(m)
  m.area='lounge'
  lounge(m)
  m.area='dining'
  dining(m)
  m.area='utilities'
  for(const s of [-1,1]){
    m.cast(s*4.357,.543,-.39,.145,.466,1.38,trim,.019)
    for(let i=0;i<4;i++)m.box(s*4.272,.677+i*.024,-.39,.019,.009,1.342,0x716f64)
    m.end(s*4.279,.543,-.39,-s*1.364,.44,'heater')
    m.box(s*4.422,1.008,-.39,.021,.027,3.44,trim)
    m.box(s*4.39,1.012,.29,.08,.096,.105,trim)
  }
  m.cast(-4.307,2.306,-.39,.254,.317,1.24,trim,.044)
  m.box(-4.181,2.301,-.875,.011,.012,.16,0x7f877f)
  m.box(-4.179,2.301,.102,.008,.013,.024,0x498856)
  m.box(-4.166,2.191,-.39,.047,.046,1.127,0x6f726e)
  m.box(-4.148,2.179,-.39,.045,.017,1.126,trim)
  m.end(-4.422,1.751,-1.571,.826,.687,'calendar',1.2)
  m.rod([-4.394,2.193,-1.038],[-4.395,1.04,-1.09],.011,trim)
}
