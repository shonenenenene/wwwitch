// Run separately from the fast node:test suite. Uses the existing development
// clock and checkpoints, never exposes test controls in a production build.
import assert from 'node:assert/strict'
import { chromium, webkit, devices } from 'playwright'
import { createServer } from 'vite'
import { finalLantern } from '../src/shaft/route.ts'

const browsers=[
  [webkit, 'iPhone 13', {}],
  [chromium, 'Pixel 7', {channel:process.env.CHROME_CHANNEL, args:['--enable-unsafe-swiftshader']}],
]
// Read the composite seen by the player. A populated WebGL buffer alone
// cannot detect the case where a resize leaves only the HUD on screen.
async function frameColors(page){
  const png=await page.screenshot()
  const coverage=await page.evaluate(async data=>{
    const image=new Image()
    image.src='data:image/png;base64,'+data
    await image.decode()
    const ctx=document.createElement('canvas').getContext('2d')
    ctx.drawImage(image,0,0,100,100)
    const pixels=ctx.getImageData(25,18,50,24).data
    const colors=new Set()
    for(let i=0;i<pixels.length;i+=4)colors.add((pixels[i]<<16)+(pixels[i+1]<<8)+pixels[i+2])
    return colors.size
  },png.toString('base64'))
  return coverage
}

async function assertSceneVisible(page){
  // The dev clock is manual. Let the compositor present the newly drawn
  // surface on real animation frames, especially after context restoration.
  for(let frame=0;frame<12;frame++){
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
      window.advanceTime(32)
      requestAnimationFrame(()=>resolve())
    })))
    if(await frameColors(page)>24)return
  }
  assert.fail('Only the HUD was visible after 12 rendered frames')
}

async function exercise(page,url){
  const errors=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{
    if(message.type()==='error')errors.push(message.text().slice(-400))
  })

  let releaseCabin,releaseStone
  const cabin=new Promise(resolve=>{releaseCabin=resolve})
  const stone=new Promise(resolve=>{releaseStone=resolve})
  await page.route('**/cabin.glb',async route=>{await cabin;await route.continue()})
  await page.route('**/colossi.glb',async route=>{await stone;await route.continue()})
  const ready=page.locator('main[data-ready=true]')
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms)
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()))
  try{
    await page.goto(url+'?test',{waitUntil:'domcontentloaded'})
    await page.locator('[data-start-dossier]').tap()
    await page.locator('[data-dossier-scroll]').waitFor({state:'visible'})
    assert.equal(await ready.count(),0)
    assert.equal(await page.locator('[data-dossier-scroll] a[download]').getAttribute('href'),'/resume-ru.pdf')
    releaseCabin()
    await ready.waitFor()
    releaseStone()
    await page.getByRole('button',{name:/^(Закрыть|Close)$/i}).tap()
    await tick(1180)
    await page.getByRole('button',{name:/Высадка|Deploy/i}).tap()
    for(let i=0;i<16 && (await state()).mode!=='play';i++)await tick(650)
    await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='play')
    const pad=page.locator('[data-joystick]')
    await pad.waitFor()
    for(const index of [1,4,7,9,10,11,12,15]){
      assert.ok(await page.evaluate(i=>window.seekPlayCheckpoint(i),index))
      await tick(120)
      const {eye,player}=await state()
      assert.ok(eye.every(Number.isFinite) && Number.isFinite(player.y))
    }

    // Playwright's touchscreen API supports taps. For a held stick and a drag
    // send the actual pointer sequence, including cancellation without a
    // lostpointercapture callback (the interrupted-gesture regression).
    const pointer=(target,type,x,y)=>target.evaluate((el,{type,x,y})=>{
      const r=el.getBoundingClientRect()
      el.setPointerCapture=()=>{}
      el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',
        pointerId:41,isPrimary:true,buttons:type==='pointerdown'?1:0,button:0,
        clientX:r.left+r.width/2+x,clientY:r.top+r.height/2+y}))
    },{type,x,y})
    await pointer(pad,'pointerdown',0,-45)
    await tick(2800)
    await pointer(pad,'pointercancel',0,0)
    assert.equal(await pad.getAttribute('data-active'),null,'cancel must release movement')
    const view=page.locator('[data-view-surface]')
    await pointer(view,'pointerdown',0,0)
    await pointer(view,'pointermove',0,-105)
    await pointer(view,'pointerup',0,-105)
    await tick(140)
    const close=await state()
    assert.ok(Math.abs(close.player.z-finalLantern.z)<.7)
    assert.ok(close.heading[1]>.4)
    const action=page.getByRole('button',{name:/Вернуться к ЛЭП|Return to the tower/i})
    await action.waitFor({state:'visible'})
    await page.setViewportSize({width:844,height:390})
    await page.waitForFunction(()=>window.innerWidth>window.innerHeight)
    await tick(120)
    await assertSceneVisible(page)
    await action.tap()
    await tick(1100)
    const end=await state()
    assert.equal(end.player.liftProgress,0)
    assert.equal(end.layer,0)
    assert.ok(end.player.z>20 && end.player.z<40)
    // Test a mobile tab that got its GPU surface back after an interruption.
    const viewport=()=>page.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      return [...gl.getParameter(gl.VIEWPORT),gl.isEnabled(gl.SCISSOR_TEST)]
    })
    const before=await viewport()
    const supported=await page.evaluate(()=>{
      const canvas=document.querySelector('canvas')
      const extension=canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
      if(!extension)return false
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>extension.restoreContext(),250),{once:true})
      extension.loseContext()
      return true
    })
    if(supported){
      await page.locator('main[data-paused=true][data-ready=true]').waitFor()
      await page.getByRole('button',{name:/Продолжить|Resume/i}).first().tap()
      await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='play')
      await tick(120)
      assert.deepEqual(await viewport(),before)
      assert.equal((await state()).player.liftProgress,0)
      await assertSceneVisible(page)
    }
    // Return from the final lantern must also survive the mobile browser
    // discarding the tab. Wait for the new canvas to display the drone feed.
    await page.reload({waitUntil:'domcontentloaded'})
    await ready.waitFor()
    await assertSceneVisible(page)
    await page.getByRole('button',{name:/Продолжить|Continue/i}).first().tap()
    await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='play')
    await tick(240)
    const loaded=await state()
    assert.equal(loaded.player.liftProgress,0)
    assert.ok(Math.hypot(loaded.player.x-end.player.x,loaded.player.z-end.player.z)<.1)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await page.getByRole('button',{name:/^Начать заново$|^Start over$/i}).tap()
    await page.getByRole('button',{name:/Отмена|Cancel/i}).tap({timeout:5000})
    await page.getByRole('button',{name:/^В меню$|^Main menu$/i}).tap()
    await page.getByRole('button',{name:/Продолжить|Continue/i}).first().waitFor()
    assert.deepEqual(errors,[])
  }finally{releaseCabin();releaseStone()}
}

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
try{
  await server.listen()
  for(const [engine,device,options] of browsers){
    const browser=await engine.launch(options)
    try{
      const page=await browser.newPage({...devices[device],deviceScaleFactor:1})
      const base=server.resolvedUrls.local[0]
      const text=await browser.newPage({...devices[device],javaScriptEnabled:false})
      const assets=[]
      text.on('request',req=>assets.push(req.resourceType()))
      for(const path of ['resume','resume/en/']){
        await text.goto(base+path)
        assert.equal(await text.locator('script').count(),0)
        assert.ok(await text.locator('a[download]').isVisible())
        assert.equal(await text.evaluate(()=>document.documentElement.scrollWidth),text.viewportSize().width)
      }
      assert.ok(assets.every(type=>['document','image','font'].includes(type)))
      await text.close()
      await exercise(page,base)
      console.log(device,'OK')
    }finally{await browser.close()}
  }
}finally{await server.close()}
