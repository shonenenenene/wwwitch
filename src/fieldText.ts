import type { Language } from './i18n.ts'
import { displayName, records } from './profile.ts'

// Only the in-game recording gets an English track. The actual CV uses profile.ts untouched.
type Frame={ heading:string; subtitle:string; stack:string; text:string }
const bookends:Record<Language,[Frame,Frame]>={
  ru:[{heading:displayName,subtitle:'Передача смены',stack:'Fullstack-разработчик',
    text:`Привет. Я ${displayName}, инженер станции. Пока ты осваиваешься, покажу, что здесь делал. Начнём со стола. Видишь лист с кнопками?`},
    {heading:'Два удара',subtitle:'Связь между постами',stack:'Конец записи',
    text:'Раньше мы с напарником так перекликались. Два удара по трубе означают «я здесь». Вот, кажется, и всё. Если заблудишься, постучи два раза.'}],
  en:[{heading:displayName,subtitle:'Shift handover',stack:'Full-stack developer',
    text:`Hi. I’m ${displayName}, the station engineer. While you’re finding your way around, let me show you what I worked on here. Let’s start at the desk. See the sheet with the buttons on it?`},
    {heading:'Two knocks',subtitle:'Between stations',stack:'End of recording',
    text:'My partner and I used to signal to each other like that. Two knocks on a pipe mean “I’m here.” Well, that’s about it. If you get lost, knock twice.'}],
}
const englishRecords=[
  ['From mockups to a component library','At Sebbia, I built a UI component library and worked with our designer on the handoff to developers. At Pushkeen, I introduced React Hook Form and Zod for admin panels. That made it easier to reuse forms and validation across projects.'],
  ['A game for thousands of players','My team and I built a game for a company event that thousands of people played. On other projects, I worked on educational Telegram Mini Apps and an interactive map for touch tables.'],
  ['From code to launch','I set up Docker builds and automated deployments. I deploy projects to VPS servers for the company and its clients, and configure domains, SSL and monitoring. When something goes wrong, I trace it through the logs and fix the underlying problem.'],
]
export function reportFrames(lang:Language):Frame[]{
  const [start,end]=bookends[lang]
  return [start,...records.map(({heading,text,subtitle,stack},i)=>({
    subtitle,stack,heading:lang==='ru'?heading:englishRecords[i][0],text:lang==='ru'?text:englishRecords[i][1],
  })),end]
}

export const fieldCopy={
  ru:{
    desk:{title:'Журнал смены',latest:'Последняя запись',entry:'Сброс опять забрал всю воду. Ушёл за водой. Вернусь к поливу.',
      map:(sector:string)=>`На схеме карандашом отмечен путь через лифт «${sector}». На полях — рисунки одного дерева, от ростка с двумя листьями до дерева перед входом.`,
      door:'На двери нацарапано «Два удара — я здесь».',terminal:'Компьютер',cv:'Открыть резюме',record:'Посмотреть запись · 1 мин',back:'Вернуться в вагончик'},
    archive:'Архив смен',resume:'Продолжить',pause:'Пауза',seek:'Перемотка отчёта',
    guide:(sector:string)=>`Вы управляете поисковым роботом. Осмотрите бонсай и прочитайте журнал инженера на компьютере в вагончике. Если погаснет свет, проверьте щиток снаружи и включите реле под опорой ЛЭП. Со двора слева от входа видны лавка и бонсай, справа открыта мастерская. Идите прямо до поперечного моста и поверните налево. Под оранжевой лампой пройдите через портал «${sector}» к платформе лифта. Без электричества лифт не работает. После подачи питания нажмите E в кабине. Внизу справа на столе лежит сумка с бесконечным запасом светочей. Идите по настилу к водосбросу. На склоне вас подхватит течение. В трубе можно осматриваться, после водопада плывите к лестнице.`,
  },
  en:{
    desk:{title:'Shift log',latest:'Last entry',entry:'The spillway took all the water again. Gone to get more. I’ll be back in time to water the tree.',
      map:(sector:string)=>`A pencil line on the plan leads through lift ${sector}. In the margins are sketches of the same tree, from a two-leaf seedling to the tree outside the door.`,
      door:'Scratched into the door: “Two knocks mean I’m here.”',terminal:'Computer',cv:'Open résumé',record:'Play recording · 1 min',back:'Return to the trailer'},
    archive:'Shift archive',resume:'Resume',pause:'Pause',seek:'Seek through recording',
    guide:(sector:string)=>`You control a search robot. Inspect the bonsai and read the engineer’s log on the computer in the trailer. If the lights go out, check the cabinet outside and reset the relay under the pylon. In the yard, there’s a bench and a bonsai to the left of the entrance. The workshop is open on the right. Go straight to the bridge and turn left. Under the orange light, pass through gate ${sector} to reach the lift. The lift won’t run without power. Once power is back, press E in the lift. The bag on the right downstairs supplies unlimited flares. Follow the walkway to the spillway. The current takes over on the slope. Look around inside the pipe. Swim to the stairs after the waterfall.`,
  },
} as const

const touchControls:Record<Language,string[][]>={
  ru:[['Левый круг','Идти, дальше от центра — бежать'],['Свайп','Осмотреться'],['Кнопка у предмета','Осмотреть или выбрать пластинку'],
    ['Сменить','По очереди выбирает подобранные предметы и освобождает руки.'],
    ['Катить','Подойдите к бонсаю и нажмите «Катить». Ведите тележку левым кругом. Чтобы оставить её, нажмите «Отпустить».'],
    ['Бросить','Коснитесь для укладки у ног или удерживайте для дальнего броска'],['↑ / ↓','На суше — прыжок; в воде — всплыть или погрузиться'],['Двойная стрелка','Включить или выключить полную тягу'],['Ⅱ','Пауза и меню']],
  en:[['Left stick','Drag to walk; drag farther to run'],['Swipe','Look around'],['Object button','Inspect an object or choose a record'],
    ['Switch','Cycle through collected items and free your hands.'],
    ['Roll','Approach the bonsai and tap Roll. Steer the cart with the left stick. Tap Let go to leave it.'],
    ['Throw','Tap to drop a flare at your feet. Hold and release to throw it farther.'],['↑ / ↓','Jump on land; rise or dive underwater'],['Double arrow','Toggle full thrust'],['Ⅱ','Pause and open the menu']],
}
const keys:Record<Language,string[][]>={
  ru:[['W A S D','Двигаться'],['Мышь','Обзор. Клик по сцене возвращает управление мышью. Если захват недоступен, удерживайте кнопку и тяните.'],['Shift','Бежать'],['Пробел','Прыгнуть'],
    ['Колесо ↑ / ↓','Листать подобранные предметы назад или вперёд. «Свободные руки» убирает предмет без броска.'],
    ['E','Осмотреть предмет, выбрать пластинку или взять светоч'],['ЛКМ / ПКМ','С веником удерживайте для замаха влево или вправо, отпустите для взмаха. ЛКМ включает воздуходувку. ПКМ зажигает светоч. Зажмите ПКМ ещё раз и отпустите для броска.'],
    ['Shift в воде','Дать полную тягу двигателя'],['В воде','Плыть по взгляду; пробел вверх, C вниз'],
    ['F','Взяться за тележку с бонсаем или отпустить её. Идите с помощью WASD. Тележка повернёт вслед за вами.'],
    ['R','Вернуться на площадку'],['M','Переключить звук'],['Esc','Пауза и меню']],
  en:[['W A S D','Move'],['Mouse','Look around. Click the scene to capture the mouse again. If capture is unavailable, click and drag.'],['Shift','Run'],['Space','Jump'],
    ['Wheel ↑ / ↓','Cycle backward or forward through collected items. Hands free puts the item away without dropping it.'],
    ['E','Inspect an object, choose a record or pick up a flare'],['LMB / RMB','Hold to wind up left or right, release to sweep. Hold LMB to blow. Press RMB to light a flare, then hold and release RMB to throw.'],
    ['Shift underwater','Engage full thrust'],['Underwater','Swim where you look; Space to rise, C to dive'],
    ['F','Grab or release the bonsai cart. Move with WASD; the cart turns with you.'],
    ['R','Return to the checkpoint'],['M','Toggle sound'],['Esc','Pause and open the menu']],
}
export const controlsRows=(lang:Language,touch:boolean)=>(touch?touchControls:keys)[lang]
