import { test, expect } from "@playwright/test";
test("map search, evidence and theme", async ({ page }) => {
  page.on("pageerror", (e) => console.error(e));
  await page.goto("/");
  await expect(page.locator(".pin").first()).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "test-results/atlas.png" });
  await page.getByLabel("Global search").fill("TOR4");
  await expect(page.locator(".pin")).toHaveCount(1);
  await page.locator(".pin").first().click();
  await expect(page.locator(".profile")).toContainText("15 MW");
  await page.getByTitle("Close", { exact: true }).click();
  await page.getByTitle("Switch theme").click();
  await expect(page.locator("main")).toHaveClass("light");
});

test("historical graph, chart, follows and review gate", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/?country=CA&date=2026-12-20");
  await page.getByText("Equinix KA1", { exact: true }).first().click();
  await page.getByText("Follow development", { exact: true }).click();
  await page.getByTitle("Close", { exact: true }).click();
  await page.getByRole("button", { name: "Watchlist" }).click();
  await expect(page.locator("article")).toContainText("EllisDon");
  await page.getByRole("button", { name: "Relationships" }).click();
  await expect(page.locator("article canvas:visible").first()).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole("button", { name: "Analytics" }).click();
  await expect(page.locator("article canvas:visible").first()).toBeVisible({
    timeout: 20000,
  });
  await page.getByLabel("Catalogue date").fill("2015-12-31");
  await expect(page.locator("article")).toContainText("7 distinct");
  await page.getByRole("button", { name: "Management" }).click();
  await page.getByText("Load queue").click();
  await expect(page.locator("article")).toContainText(
    "Check the management token",
  );
});

test("mobile list and profile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?country=CA&view=Developments");
  await page.locator(".row").first().click();
  await expect(page.locator(".profile h1")).toBeVisible();
  await page.screenshot({ path: "test-results/mobile.png" });
});

test("research tabs and date-scoped investment", async ({ page }) => {
  await page.goto("/?country=CA&view=Overview&date=2026-12-20");
  await expect(page.locator("article")).toContainText("92");
  await page.getByRole("button", { name: "Investment", exact: true }).click();
  await expect(page.locator("article")).toContainText("500,000,000");
  await page.locator("article").getByText("Vantage QC24").click();
  await expect(page.locator(".profile")).toContainText("32 MW");
  await page.locator(".profile").getByText("Timeline", { exact: true }).click();
  await expect(page.locator(".track").first()).toBeVisible();
  await page.getByTitle("Close", { exact: true }).click();
  await page
    .locator("nav")
    .getByRole("button", { name: "Companies", exact: true })
    .click();
  await page.getByLabel("First company").selectOption("EllisDon");
  await page.getByLabel("Second company").selectOption("Equinix");
  await expect(page.locator("article")).toContainText(
    "Shared developments · 4",
  );
});

test("commitments exclude undisclosed values and honour dates", async ({
  page,
}) => {
  await page.goto("/?country=CA&view=Analytics&date=2026-12-20");
  await expect(page.locator(".finance")).toContainText("645,000,000", {
    timeout: 15000,
  });
  await expect(page.locator(".finance")).toContainText("322,500,000");
  await page.getByLabel("Catalogue date").fill("2024-12-31");
  await expect(page.locator(".finance")).toContainText("145,000,000");
  await expect(page.locator(".finance")).not.toContainText("645,000,000");
});

test("contractor coverage and unknowns are distinct", async ({ page }) => {
  await page.goto("/?country=CA&view=Management&date=2026-12-20");
  const management = page.locator("article");
  await expect(management).toContainText("Contractor evidence · 16 of 92");
  await expect(management).toContainText(
    "2 with engineering only · 74 without either",
  );
  await management.getByText("Review documented scopes").click();
  await expect(management).toContainText(
    "TR5 · PCL Constructors Canada Inc. · General contractor",
  );
  const received = page.waitForEvent("download");
  await management.getByText("Export visible coverage").click();
  expect((await received).suggestedFilename()).toBe("contractor-coverage.csv");
});

test("tray persistence, Toronto drill-down and shared addresses", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/?country=CA&date=2026-12-20");
  await page.getByTitle("Hide navigation").click();
  await page.getByTitle("Hide results").click();
  await page.reload();
  await expect(page.locator("nav,aside")).toHaveCount(0);
  await page.getByTitle("Show navigation").click();
  await page.getByTitle("Show results").click();
  const toronto = page.locator('.pin[data-projects~="TOR1"]');
  await expect(toronto).toBeVisible();
  await toronto.hover();
  await expect(toronto.locator("span")).toHaveAttribute(
    "data-label",
    /^Toronto · \d+ developments$/,
  );
  await expect(toronto).not.toHaveAttribute("title");
  await page.mouse.move(0, 0);
  await page.waitForTimeout(8500);
  await page.screenshot({ path: "test-results/national.png" });
  await toronto.click();
  await expect(toronto).not.toHaveAttribute("data-projects", /TOR4/);
  await toronto.click();
  await expect(page.locator('.pin[data-projects~="TOR2"]')).not.toHaveAttribute(
    "data-projects",
    /TOR1/,
  );
  await page.waitForTimeout(6000);
  await page.screenshot({ path: "test-results/toronto.png" });
  if ((await toronto.textContent()) !== "4") await toronto.click();
  await expect(toronto).toHaveText("4");
  await expect(toronto).toHaveAccessibleName("Toronto · 4 developments");
  await toronto.click();
  await expect(page.locator(".choices button")).toHaveCount(4);
  await page.locator(".choices button").first().click();
  await expect(page.locator(".profile")).toContainText("151 Front Street West");
});

test("zooming out stays in the North American region", async ({ page }) => {
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    route.abort(),
  );
  await page.goto("/?country=CA&date=2026-12-20");
  const group = page.locator('.pin[data-projects~="TOR1"]');
  await expect(group).toHaveAttribute("data-caption", "Toronto");
  const zoomOut = page.locator(".maplibregl-ctrl-zoom-out");
  await zoomOut.click();
  await page.waitForTimeout(600);
  const request = page.waitForRequest(
    (r) =>
      r.url().includes("/api/explore?") &&
      !!new URL(r.url()).searchParams.get("bbox"),
  );
  await page.getByLabel("Search visible map").check();
  const box = new URL((await request).url()).searchParams
    .get("bbox")!
    .split(",")
    .map(Number);
  expect(box[0]).toBeGreaterThanOrEqual(-170.01);
  expect(box[1]).toBeGreaterThanOrEqual(8.99);
  expect(box[2]).toBeLessThanOrEqual(-50.99);
  expect(box[3]).toBeLessThanOrEqual(84.01);
});

test("compact overview keeps both eastern city labels clear of adjacent pins", async ({
  page,
}) => {
  await page.setViewportSize({ width: 885, height: 589 });
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    route.abort(),
  );
  await page.goto("/?country=CA&date=2026-12-20");
  await page.getByTitle("Hide results").click();
  await page.mouse.move(0, 0);
  await expect(page.locator(".warning")).toBeVisible();
  await page.mouse.move(470, 290);
  await page.mouse.wheel(0, 75);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(650);
  for (const city of [
    "Saint John",
    "Lévis / Quebec City",
    "Rimouski",
    "Montreal",
  ]) {
    const pin = page.locator('.pin[data-city="' + city + '"]');
    await expect
      .soft(pin)
      .toHaveAttribute("data-caption", city, { timeout: 1500 });
  }
  await page.screenshot({ path: "test-results/compact.png" });
  const pair = page.locator('.pin[data-projects~="QC24"]');
  await expect(pair).toHaveAttribute("data-projects", /QS-Q01/);
  await pair.click();
  await expect(pair).toHaveAttribute("data-projects", "QC24");
  await expect(page.locator('.pin[data-projects="QS-Q01"]')).toBeInViewport();
});

test("regional drill-down labels every visible site and cluster across markets", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 885, height: 589 });
  await page.goto("/?country=CA&date=2026-12-20");
  await page.getByTitle("Hide results").click();
  for (const [id, style] of [
    ["MTL1", "positron"],
    ["TOR1", "dark"],
    ["VAN1", "liberty"],
    ["CL1", "liberty"],
  ]) {
    await page.getByLabel("Map style").selectOption(style);
    const pin = page.locator('.pin[data-projects~="' + id + '"]');
    await expect(pin).toBeInViewport();
    await pin.click();
    await page.mouse.move(0, 0);
    await expect(page.locator(".pin.local-label").first()).toBeAttached();
    await expect
      .poll(() =>
        page.locator(".atlas").evaluate((map) => {
          const box = map.getBoundingClientRect();
          const visible = Array.from(
            map.querySelectorAll<HTMLElement>(".pin"),
          ).filter((el) => {
            const r = el.getBoundingClientRect(),
              x = r.left + r.width / 2,
              y = r.top + r.height / 2;
            return (
              x > box.left && x < box.right && y > box.top && y < box.bottom
            );
          });
          return (
            visible.length > 1 &&
            visible.every(
              (el) =>
                el.dataset.caption &&
                (!el.dataset.site ||
                  el.dataset.caption.includes(el.dataset.site)) &&
                getComputedStyle(el, "::before").content !== "none",
            )
          );
        }),
      )
      .toBe(true);
    if (id === "MTL1") {
      await expect(page.locator('.pin[data-projects~="MT2"]')).toHaveAttribute(
        "data-caption",
        /Equinix MT2/,
      );
      await expect(
        page.locator('.pin[data-projects~="GOOG-BEA"]'),
      ).toHaveAttribute("data-caption", /Google Beauharnois proposal/);
    }
    await page.getByTitle("Fit Canada").click();
    await expect(page.locator(".pin.local-label")).toHaveCount(0);
  }
});

test("country selection, state scope and US profile", async ({page}) => {
  await page.goto("/?date=2026-12-20");
  const count = page.locator(".directory h2 span");
  await expect(count).toHaveText("707");
  await page.getByRole("group", {name:"Country"}).getByText("United States").click();
  await expect(count).toHaveText("581");
  await expect(page).toHaveURL(/country=US/);
  await expect(page.getByTitle("Fit United States")).toBeVisible();
  const state = page.getByLabel("State or province");
  await expect(state).toContainText("Texas");
  await expect(state).not.toContainText("Ontario");
  await expect(page.locator(".pin").first()).toBeVisible();
  await page.screenshot({path:"test-results/us.png"});
  await state.selectOption("New Jersey");
  await page.locator(".directory .row").filter({hasText:"Equinix NY6"}).click();
  await expect(page.locator(".profile")).toContainText("United States");
});

test("analytics separates US dollars from Canadian dollars", async ({page}) => {
  await page.goto("/?view=Analytics&date=2026-12-20");
  const panel = page.locator(".finance");
  await expect(panel).toContainText("645,000,000", {timeout:15000});
  await page.getByLabel("Commitment currency").selectOption("USD");
  await expect(panel).toContainText("27,307,000,000");
  await expect(panel).not.toContainText("645,000,000");
});

test("analytics and company portfolios include later pages",async({page})=>{
  await page.goto("/?date=2026-12-20&view=Analytics");
  await expect(page.locator("article")).toContainText("707 distinct");
  await page.getByRole("button",{name:"Companies",exact:true}).click();
  await expect(page.locator("article")).toContainText("Flexential · 42 projects");
});

test("keyboard resize, approximate search and profile focus",async({page})=>{
  await page.goto("/?date=2026-12-20&view=Developments");
  const bar=page.getByRole("separator",{name:"Results width"});
  await bar.press("ArrowRight");
  await page.reload();
  await expect(bar).toHaveAttribute("aria-valuenow","332");
  await page.keyboard.press("/");
  await expect(page.getByLabel("Global search")).toBeFocused();
  await page.keyboard.type("Equniix");
  await expect(page.getByText("Showing similar spellings")).toBeVisible();
  const row=page.locator(".directory .row").first();
  await row.press("Enter");
  await expect(page.locator(".profile")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(row).toBeFocused();
});

test("timeline warms the next year and reuses its response",async({page})=>{
  let calls=0;
  page.on("request",r=>{if(r.url().includes("/api/explore?")&&r.url().includes("as_of=2025-12-31"))calls++});
  await page.goto("/?country=CA&date=2024-12-31&view=Developments");
  await expect(page.locator(".directory .row").first()).toBeVisible();
  await page.getByRole("button",{name:"Play",exact:true}).click();
  await expect.poll(()=>calls).toBe(1);
  await expect(page.getByLabel("Catalogue date")).toHaveValue("2025-12-31");
  await page.getByRole("button",{name:"Pause",exact:true}).click();
  expect(calls).toBe(1);
});

test("100k map response stays bounded and panning preserves pins", async ({page})=>{
  await page.setViewportSize({width:885,height:589});
  await page.route("https://tiles.openfreemap.org/**",r=>r.abort());
  await page.route("**/api/explore?*",r=>{
    const markers=Array.from({length:320},(_,i)=>{
      const longitude=-122+i%20*2.5, latitude=29+Math.floor(i/20)*1.4;
      return {country:"US",longitude,latitude,id:"S"+i,name:"Example "+i,region:"Sample",
        metro:"City "+i,city:"City "+i,last_reported_status:"Unknown",accuracy:"City",
        weight:i<160?313:312,extent:[longitude,latitude,longitude+0.1,latitude+0.1]};
    });
    return r.fulfill({json:{total:100000,items:markers.slice(0,100),markers,companies:[],finance:{},regions:[],statuses:[]}});
  });
  await page.goto("/?date=2026-12-20&country=US");
  await expect(page.locator(".directory h2 span")).toHaveText("100000");
  await page.getByTitle("Hide results").click();
  await expect(page.locator(".pin").first()).toBeVisible();
  await expect.poll(()=>page.locator(".pin").evaluateAll(nodes=>nodes.reduce((s,n)=>s+Number(n.textContent),0))).toBe(100000);
  const canvas=page.locator("canvas").first();
  await canvas.focus();
  const first=await page.locator(".pin").first().elementHandle();
  await canvas.press("ArrowLeft");
  await page.waitForTimeout(700);
  expect(await first!.evaluate(el=>el.isConnected)).toBeTruthy();
  expect(await page.locator(".pin").count()).toBeLessThanOrEqual(320);
});

test("relationship failure leaves projects usable",async({page})=>{
 await page.route("**/api/relationships?*",r=>r.fulfill({status:503}));
 await page.goto("/?date=2026-12-20&view=Companies");
 await expect(page.getByRole("alert")).toContainText("Company links unavailable");
 await expect(page.locator(".directory .row")).toHaveCount(100);
});

test("recovers from corrupted localStorage and invalid basemap", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("watch", "{bad-json");
    localStorage.setItem("views", '["javascript:alert(1)","not-a-query"]');
    localStorage.setItem("recent", "42");
    localStorage.setItem("read", "{bad");
    localStorage.setItem("basemap", "invalid-style");
  });
  await page.route("https://tiles.openfreemap.org/**", (route) => route.abort());
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?date=2026-12-20");
  await expect(page.locator(".pin").first()).toBeVisible({ timeout: 20000 });
  await expect(page.getByLabel("Map style")).toHaveValue("dark");
  await page.getByRole("button", { name: "Watchlist" }).click();
  await expect(page.locator("article h1")).toHaveText("Watchlist");
  expect(errors).toEqual([]);
});

test("all pages contribute suggestions and market links",async({page})=>{
  await page.goto("/?date=2026-12-20&view=Developments");
  await expect(page.locator('#suggestions option[value="eStruxture VAN-3"]')).toHaveCount(1);
  await page.getByLabel("Global search").fill("eStruxture VAN-3");
  await page.locator(".directory .row").filter({hasText:"eStruxture VAN-3"}).click();
  await page.getByRole("button",{name:"Related",exact:true}).click();
  await expect(page.locator(".profile")).toContainText("eStruxture VAN-2");
  await expect(page.locator(".profile")).toContainText("Equinix VA1");
});

test("combined overview names weighted clusters without external tiles",async({page})=>{
  await page.route("https://tiles.openfreemap.org/**",r=>r.abort());
  await page.setViewportSize({width:885,height:589});
  await page.goto("/?date=2026-12-20");
  await page.getByTitle("Hide results").click();
  await page.mouse.move(0,0);
  await expect(page.locator(".warning")).toBeVisible();
  for(const city of ["Toronto","Ashburn","Chicago","Vancouver"])
    await expect(page.locator('.pin[data-caption^="'+city+'"]').first()).toBeVisible();
  for(const [width,height] of [[885,589],[390,844],[1440,900]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(500);
    await expect.poll(()=>page.locator(".atlas").evaluate(map=>{
      const rect=map.getBoundingClientRect();
      return Array.from(map.querySelectorAll<HTMLElement>(".pin")).filter(pin=>{
        const r=pin.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        return x>=rect.left && x<=rect.right && y>=rect.top && y<=rect.bottom && !pin.dataset.caption;
      }).map(pin=>pin.getAttribute("aria-label"));
    })).toEqual([]);
  }
});

test("status map preserves mixed groups and the layer preference",async({page})=>{
  await page.setViewportSize({width:885,height:589});
  await page.goto("/");
  await page.getByTitle("Color by status").click();
  await expect(page.locator('.pin[data-status="Mixed"]').first()).toHaveAttribute("aria-label",/developments.*(operational|Operational|construction|Unknown)/);
  await page.locator(".status-key summary").click();
  await expect(page.locator(".status-key")).toContainText("Operational");
  await page.waitForTimeout(900);
  await page.screenshot({path:"test-results/status.png"});
  await page.reload();
  await expect(page.getByTitle("Color by status")).toHaveAttribute("aria-pressed","true");
  await page.getByTitle("Color by status").click();
  await expect(page.locator(".pin[data-status]")).toHaveCount(0);
});

test("contractor discovery, coverage and portfolio export",async({page})=>{
  await page.goto("/?date=2026-12-20&view=Contractors");
  await page.getByLabel("Find a firm").fill("EllisDon");
  await expect(page.locator(".sheet summary").first()).toContainText("EllisDon");
  await page.locator(".sheet summary").first().click();
  await expect(page.locator(".sheet")).toContainText("Also named on the same developments");
  await expect(page.getByText("Export portfolios (1)")).toHaveAttribute("href",/^data:text\/csv/);
  await page.screenshot({path:"test-results/portfolio.png"});
})

test("site evidence distinguishes likely operation from occupancy", async ({page})=>{
  await page.goto("/?view=Developments&date=2026-12-21");
  for (const [query,name,status,text] of [
    ["1215 Integrity","Digital Realty DFW25","Likely operational","Baxtel"],
    ["21711 Filigree","Equinix DC1","Operational","Google Cloud"],
    ["3650 Danforth","STACK Infrastructure TOR01","Completed","EllisDon"],
    ["7232 E Elliot","Google Mesa","Completed","JE Dunn Construction"]
  ]){
    await page.getByLabel("Global search").fill(query);
    await page.locator(".directory .row").filter({hasText:name}).first().click();
    await expect(page.locator(".profile")).toContainText(status);
    await expect(page.locator(".profile")).toContainText(text);
    await page.screenshot({path:"test-results/"+name.split(" ")[0]+".png"});
    await page.getByTitle("Close",{exact:true}).click();
  }
})

test("facility use filters and distinct property roles", async ({page})=>{
  await page.goto("/?date=2026-12-21&view=Developments&q=xAI");
  await page.getByLabel("Facility use").selectOption("AI inference");
  await expect(page.locator(".directory .row")).toHaveCount(1);
  await page.reload();
  await expect(page.getByLabel("Facility use")).toHaveValue("AI inference");
  await page.locator(".directory .row").filter({hasText:"xAI Spam"}).click();
  await expect(page.locator(".profile")).toContainText("AI inference");
  await page.goto("/?date=2026-12-21&view=Developments&q=Saline");
  await page.locator(".directory .row").filter({hasText:"Stargate Saline"}).click();
  for(const role of ["Owner · RD Michigan Property Owner I LLC","Tenant · Oracle","Customer · OpenAI"])
    await expect(page.locator(".profile")).toContainText(role);
});

test("Early Signals separates filings, persists bookmarks and opens supporting profiles", async ({page}) => {
  await page.goto("/?date=2026-12-22");
  await page.getByRole("button",{name:"Early Signals",exact:true}).click();
  const list = page.locator(".signals");
  await expect(list.locator("li")).toHaveCount(14);
  await list.getByLabel("Signal type").selectOption("Power");
  await expect(list.locator("li")).toHaveCount(1);
  await expect(list).toContainText("Indus");
  await list.getByLabel("Signal type").selectOption("");
  await page.getByLabel("Global search").fill("DFW10");
  await expect(list.locator("li")).toHaveCount(1);
  await list.getByRole("button",{name:/Save Red Oak/}).click();
  await page.getByLabel("Global search").fill("");
  await page.reload();
  await list.getByText("Saved only").click();
  await expect(list.locator("li")).toHaveCount(1);
  await list.getByText("View development").click();
  await expect(page.locator(".profile")).toContainText("Red Oak");
  await page.goto("/?view=Early+Signals&country=US&date=2026-03-19");
  await expect(list.locator("li")).toHaveCount(4);
  await expect(list).not.toContainText("DFW11");
  await page.setViewportSize({width:390,height:780});
  await expect(list.getByText("Export CSV")).toBeVisible();
  expect(await list.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
});

test("signal targets follow the catalogue date and profiles stay above playback",async({page})=>{
  for(const [date,expected] of [["2026-01-27","Filed target"],["2026-12-22","Target passed"]]){
    await page.goto("/?view=Early+Signals&q=Mansfield&date="+date);
    await expect(page.locator(".signals .target")).toContainText(expected);
  }
  await page.setViewportSize({width:885,height:589});
  await page.getByText("View development").click();
  const panel=page.locator(".profile");
  await expect(panel).toContainText("Mansfield");
  for(const width of [885,1024,390,1280]){
    await page.setViewportSize({width,height:589});
    if(width===885)await page.screenshot({path:"test-results/mansfield.png"});
    await panel.evaluate(el=>el.scrollTop=el.scrollHeight);
    await expect.poll(()=>panel.evaluate(el=>{
      const rect=el.getBoundingClientRect();
      return rect.top>=document.querySelector("header")!.getBoundingClientRect().bottom-1 &&
        rect.bottom<=document.querySelector("footer")!.getBoundingClientRect().top+1 &&
        rect.right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollHeight<=innerHeight+1;
    })).toBe(true);
  }
  await page.goto("/?date=2026-12-22#BELL-KAM");
  await expect(panel).toContainText("Technology partner · Groq");
  await expect(panel).toContainText("June 2025");
  await expect(panel).not.toContainText("Actual unknown");
});

test("relationship canvas pans by dragging and stops zooming out at fit",async({page})=>{
  await page.goto("/?view=Relationships&country=CA&date=2026-12-22");
  const frame=page.locator(".graph-canvas");
  await expect(frame.locator("canvas").first()).toBeVisible({timeout:20000});
  const out=page.getByLabel("Zoom out graph");
  await expect(out).toBeDisabled();
  await page.getByLabel("Zoom in graph").click();
  await expect(out).toBeEnabled();
  const r=(await frame.boundingBox())!;
  const x=r.x+r.width*.35,y=r.y+r.height*.35;
  await page.mouse.move(x,y);
  const before=await frame.screenshot();
  await page.mouse.down();
  await page.mouse.move(x+100,y+55,{steps:8});
  await page.mouse.up();
  await expect.poll(async()=>before.equals(await frame.screenshot())).toBe(false);
  await page.getByLabel("Fit graph").click();
  await expect(out).toBeDisabled();
  await page.mouse.wheel(0,400);
  await expect(page.locator(".network output")).toHaveText("100%");
});


test("Mexico groups, market labels, regional releases and pesos", async ({page}) => {
  test.setTimeout(60000);
  await page.goto("/?date=2026-12-25");
  await page.getByRole("group",{name:"Country"}).getByText("Mexico").click();
  await expect(page.locator(".directory h2 span")).toHaveText("47");
  await expect(page.getByTitle("Fit Mexico")).toBeVisible();
  await expect(page.getByLabel("State or province")).toContainText("Yucatán");
  const pins = page.locator(".pin");
  await expect.poll(()=>pins.evaluateAll(nodes=>new Set(nodes.flatMap(n=>(n.getAttribute("data-projects")||"").split(" "))).size)).toBe(47);
  await expect(page.locator('.pin[data-projects~="MX-MS-CJS"]')).toBeInViewport();
  await expect(page.locator('.pin[data-projects~="MX-TELXIUS-CUN"]')).toBeInViewport();
  await expect(page.locator('.pin[data-projects~="MX-MS-CJS"]')).toHaveAttribute("data-city","Ciudad Juárez");
  await page.screenshot({path:"test-results/mexico.png"});
  await page.getByLabel("Global search").fill("KIO MER1");
  await expect(pins).toHaveCount(1);
  await pins.first().click();
  await expect(page.locator(".profile")).toContainText("Mexico");
  await page.goto("/?country=MX&date=2026-12-25&view=Overview");
  await page.getByText(/Cloud regions in Mexico/).click();
  await expect(page.locator("article details a")).toHaveCount(6);
  await page.goto("/?country=MX&date=2026-12-25&view=Analytics");
  await page.getByLabel("Commitment currency").selectOption("MXN");
  await expect(page.locator(".finance")).toContainText("300,000,000");
  await page.goto("/?country=MX&date=2026-12-25&view=Early+Signals");
  await expect(page.locator(".signals")).toContainText("KIO");
});

test("country filters fit compact and mobile directories", async ({page})=>{
  for (const [width,height] of [[885,589],[390,844]]) {
    await page.setViewportSize({width,height});
    await page.goto("/?view=Developments&date=2026-12-25");
    if(width===390) await page.getByTitle("Show results").click();
    const group=page.getByRole("group",{name:"Country"});
    await expect(group).toBeVisible();
    expect(await group.locator("button").evaluateAll(buttons=>
      buttons.every(b=>b.scrollWidth<=b.clientWidth+1 && b.getBoundingClientRect().width>=32))).toBeTruthy();
    await group.getByText("United States").click();
    await expect(page.locator(".directory h2 span")).toHaveText("581");
    await group.getByText("Mexico").click();
    await expect(page.locator(".directory h2 span")).toHaveText("47");
    await page.screenshot({path:"test-results/mx-list-"+width+".png"});
  }
});

test("Mexico facility evidence separates building pins, campus references and capacity history", async ({page})=>{
  const profile = page.locator(".profile");
  const open = async (id:string) => {
    await page.goto("/?country=MX&date=2026-12-25#MX-"+id);
    await expect(profile).toBeVisible();
  };
  await open("ASC-2");
  await expect(profile).toContainText("Arkansas State University");
  await expect(profile).toContainText("Campus reference");
  await expect(profile.locator(".location").getByRole("link",{name:/Mapcarta/})).toHaveAttribute("href",/^https:\/\/mapcarta.com/);
  await expect(profile.getByRole("link",{name:/31 MW · Total power/})).toHaveCount(1);
  await page.screenshot({path:"test-results/mx-campus.png"});
  await open("ASC-1");
  await expect(profile).toContainText("Directory map point");
  await expect(profile).toContainText("21 MW · Total power · Facility · Published 2022-08-23");
  await expect(profile).toContainText("25 MW · Total power · Facility · Observed 2026-12-25");
  await expect(profile).toContainText("KD Technologies");
  await open("EQ-MX2");
  await expect(profile).toContainText("Operator map point");
  await open("KIO-MEX8");
  await expect(profile).toContainText("Shared campus pin · MEX1");
});
