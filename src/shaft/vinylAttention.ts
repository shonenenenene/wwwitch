type Attention = {source:'idle'|'keys'|'pointer',index:number}
type Action = {type:'reset'} | {type:'keys'|'pointer'|'focus'|'leave',index:number}

export const initialVinylAttention:Attention={source:'idle',index:-1}

// Автофокус нужен клавиатуре, но сам по себе ничего не выкатывает.
// Как только взялись за мышь, уход с конверта не возвращает старый фокус.
export function vinylAttention(state:Attention,action:Action):Attention {
  switch(action.type){
    case 'reset':return initialVinylAttention
    case 'keys':
    case 'pointer':return state.source===action.type && state.index===action.index ? state : {source:action.type,index:action.index}
    case 'focus':return state.source==='keys' && state.index!==action.index ? {...state,index:action.index} : state
    case 'leave':return state.source==='pointer' && state.index===action.index ? {...state,index:-1} : state
  }
}

export function sleeveArrived(mask:number,index:number) {
  return index>=0 && (mask & (1<<index))!==0
}

export function visibleVinylAttention(state:Attention,mask:number) {
  return sleeveArrived(mask,state.index) ? state.index : -1
}
