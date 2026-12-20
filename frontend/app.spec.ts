import {test,expect} from '@playwright/test'
test('map search, evidence and theme',async({page})=>{
 page.on('pageerror',e=>console.error(e))
 await page.goto('/')
 await expect(page.locator('.pin').first()).toBeVisible({timeout:20000})
 await page.waitForTimeout(1200)
 await page.screenshot({path:'test-results/atlas.png'})
 await page.getByRole('searchbox').fill('TOR4')
 await page.locator('.pin').first().click()
 await expect(page.locator('.profile')).toContainText('15 MW')
 await page.getByTitle('Close',{exact:true}).click()
 await page.getByTitle('Switch theme').click()
 await expect(page.locator('main')).toHaveClass('light')
})
