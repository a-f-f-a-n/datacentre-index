// Run with Vite and the API running. Isolate app work from external tile latency.
const {chromium}=require('@playwright/test')
;(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try {
  const page=await browser.newPage({viewport:{width:885,height:589}})
  const requests={}
  page.on('request',r=>{
   const path=new URL(r.url()).pathname
   if(path.startsWith('/api/')) requests[path]=(requests[path]||0)+1
  })
  await page.route('https://tiles.openfreemap.org/**',r=>r.abort())
  const start=Date.now()
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:5173')+'/?date=2026-12-20')
  await page.locator('.pin').first().waitFor()
  const firstPin=Date.now()-start
  const times=[]
  for(const query of ['TOR4','Equinix NY6','TOR4','Equinix NY6']){
   const t=Date.now()
   await page.getByLabel('Global search').fill(query)
   await page.locator('.directory .row').filter({hasText:query}).first().waitFor()
   await page.waitForFunction(()=>document.querySelectorAll('.directory .row').length===1)
   times.push(Date.now()-t)
  }
  console.log(JSON.stringify({firstPinMs:firstPin,searchMs:times,requests}))
 } finally {await browser.close()}
})()
