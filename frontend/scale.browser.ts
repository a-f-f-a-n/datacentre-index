import {test,expect} from '@playwright/test'

test('large map, second page, filter, detail and return',async({page})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 const times:Record<string,number>={}
 const start=Date.now()
 await page.goto('/?date=2026-12-20')
 await expect(page.locator('aside h2 span')).toHaveText('50000',{timeout:60000})
 await expect(page.locator('.pin').first()).toBeVisible({timeout:20000})
 times.firstMarker=Date.now()-start
 const pinCount=await page.locator('.pin').count()
 expect(pinCount).toBeLessThanOrEqual(320)
 await expect(page.locator('.row')).toHaveCount(100)
 await expect(page.locator('aside')).not.toContainText('Loading catalogue')
 const initial=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('/api/')).map(e=>[e.name.split('?')[0],(e as PerformanceResourceTiming).transferSize,Math.round(e.duration)]))
 const first=await page.locator('.row b').first().innerText()
 let step=Date.now()
 await page.getByText('Next',{exact:true}).click()
 await expect(page.locator('.row b').first()).not.toHaveText(first,{timeout:20000})
 times.nextPage=Date.now()-step
 step=Date.now()
 await page.getByLabel('Global search').fill('Fixture 49999')
 await expect(page.locator('.row')).toHaveCount(1,{timeout:30000})
 await expect(page.locator('.row')).toContainText('Fixture 49999')
 times.search=Date.now()-step
 step=Date.now()
 await page.locator('.row').click()
 await expect(page.locator('.profile h1')).toContainText('Fixture 49999',{timeout:10000})
 times.detail=Date.now()-step
 await page.getByTitle('Close',{exact:true}).click()
 await page.getByLabel('Global search').fill('')
 await expect(page.locator('.row')).toHaveCount(100,{timeout:20000})
 const group=page.locator('.pin[aria-label*="Zoom to filter"]').first()
 await expect(group).toBeVisible()
 await group.click()
 await expect(page.getByLabel('Search visible map')).toBeChecked()
 await expect(page.locator('aside h2 span')).not.toHaveText('50000',{timeout:15000})
 expect(Number(await page.locator('aside h2 span').innerText())).toBeGreaterThan(0)
 expect(errors).toEqual([])
 console.log(JSON.stringify({times,pinCount,initial}))
})
