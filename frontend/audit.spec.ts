import {test,expect} from "@playwright/test"
for(const [width,height] of [[1280,800],[885,589],[390,844]]) {
 test("research workspace audit "+width,async({page})=>{
  test.setTimeout(120000)
  const errors:string[]=[]
  page.on("pageerror",e=>errors.push(e.message))
  page.on("response",r=>{if(r.url().includes("/api/")&&r.status()>=400)errors.push(r.url())})
  await page.setViewportSize({width,height})
  await page.goto("/?date=2026-12-20")
  if(width>800)await page.getByTitle("Hide results").click()
  await expect(page.locator(".pin[data-caption]").first()).toBeVisible({timeout:20000})
  await page.waitForTimeout(1700)
  await page.screenshot({path:"test-results/overview-"+width+".png"})
  const views=await page.locator("nav button[aria-label]").evaluateAll(nodes=>nodes.map(n=>n.getAttribute("aria-label")!))
  for(const name of views){
    if(name==="Map")continue
    await page.locator("nav").getByRole("button",{name,exact:true}).click()
    await expect(page.locator("article h1").first()).toBeVisible({timeout:10000})
    if(name==="Construction"){
      await expect(page.locator("article .event").first()).toBeVisible()
      await expect(page.locator("article")).not.toContainText("Beacon Indus Data Centre Hub")
    }
    await page.waitForTimeout(250)
    expect.soft(await page.locator("article").evaluate(el=>el.scrollWidth-el.clientWidth),name).toBeLessThanOrEqual(2)
  }
  expect(errors).toEqual([])
 })
}
