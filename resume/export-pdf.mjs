import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
let browser
try {
  await server.listen()
  browser = await chromium.launch()
  const page = await browser.newPage()
  await page.emulateMedia({media:'print'})
  for (const [language,path] of [['ru','resume/'],['en','resume/en/']]) {
    const response = await page.goto(server.resolvedUrls.local[0]+path)
    if (!response.ok() || await page.locator('html').getAttribute('lang')!==language) throw Error(path)
    await page.evaluate(()=>document.fonts.ready)
    await page.pdf({path:'public/resume-'+language+'.pdf',printBackground:true,preferCSSPageSize:true,tagged:true})
  }
} finally {
  await browser?.close()
  await server.close()
}
