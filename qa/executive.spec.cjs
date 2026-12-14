const { test, expect } = require('@playwright/test');
const target = process.env.QA_TARGET || 'qa';
const url = `https://storeengine-${target}-web.pages.dev/executive.html`;
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(120000);
async function session(browser) {
  const raw = process.env.QA_EXEC_STORAGE_STATE;
  const context = await browser.newContext({serviceWorkers:'block', ...(raw ? {storageState: JSON.parse(raw)} : {})});
  const page = await context.newPage();
  await page.goto(url);
  if (!raw) {
    if (!process.env.QA_EXEC_EMAIL || !process.env.QA_EXEC_PASSWORD) {
      await context.close();
      throw new Error('BLOCKED: configure QA Executive test account secrets or storage state');
    }
    await page.locator('input[type=email]').fill(process.env.QA_EXEC_EMAIL);
    await page.locator('input[type=password]').fill(process.env.QA_EXEC_PASSWORD);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
  }
  await page.getByText(/Registered stores/i).first().waitFor({timeout:45000});
  return {context,page};
}
test('C03 authenticated fixture detail survives reload', async ({browser}) => {
  const {context,page}=await session(browser);
  try {
    const search=page.getByPlaceholder('Store, Admin, email, ID or plan');
    await search.fill('qa-auth');
    const slug=target==='dev'?'qa-auth-49133473804-1':'qa-auth-49156666730-1-qa-verify';
    const fixture=page.getByText(slug,{exact:false}).first();
    await expect(fixture).toBeVisible();
    await page.locator('.executiveStoreCard').filter({hasText:slug}).click();
    await expect(page.getByText(/Back to stores/i)).toBeVisible();
    const detail=page.getByText(/qa-auth-/i).first();
    const before=await detail.innerText();
    await page.reload({waitUntil:'domcontentloaded'});
    await expect(page.getByText(/Back to stores/i)).toBeVisible({timeout:45000});
    await expect(page.getByText(before,{exact:true}).first()).toBeVisible();
    await page.getByText(/Back to stores/i).click();
    await expect(search).toHaveValue('qa-auth');
  } finally {await context.close();}
});
for (const fault of [503,429,409,'offline','timeout']) {
  test('X05 read-only request recovery '+fault,async ({browser})=>{
    const {context,page}=await session(browser);
    try {
      const refresh=page.getByRole('button',{name:'Refresh',exact:true});
      const isRead=r=>r.method()==='GET' && ['fetch','xhr'].includes(r.resourceType()) && /\/owner\/stores(?:[/?]|$)/.test(new URL(r.url()).pathname);
      const pending=page.waitForResponse(r=>isRead(r.request())&&r.ok(),{timeout:20000});
      await refresh.click();
      const endpoint=new URL((await pending).url());
      let injected=0;
      await context.route(u=>u.origin===endpoint.origin && u.pathname===endpoint.pathname,async route=>{
        if(route.request().method()!=='GET')return route.continue();
        injected++;
        if(fault==='offline')return route.abort('internetdisconnected');
        if(fault==='timeout')return route.abort('timedout');
        return route.fulfill({status:fault,contentType:'application/json',body:JSON.stringify({message:'Simulated QA request failure'})});
      });
      await expect(page.locator('.executiveStoreCard').first()).toBeVisible();
      await refresh.click();
      await expect.poll(()=>injected,{timeout:15000}).toBeGreaterThan(0);
      const alert=page.locator('.bzExecutiveStoreError[role=alert]');
      try { await expect(alert).toBeVisible({timeout:20000}); } catch (e) {
        console.log('X05 diagnostic', JSON.stringify({fault,injected,heading:await page.locator('h1').first().textContent().catch(()=>null),alerts:await page.getByRole('alert').count(),cards:await page.locator('.executiveStoreCard').count()}));
        throw e;
      }
      await expect(alert).toContainText('Store data could not be refreshed.');
      const retry=alert.getByRole('button',{name:'Retry stores',exact:true});
      await expect(retry).toBeEnabled();
      await context.unrouteAll({behavior:'wait'});
      const recovery=page.waitForResponse(r=>new URL(r.url()).origin===endpoint.origin && new URL(r.url()).pathname===endpoint.pathname && r.ok(),{timeout:30000});
      await retry.click();
      await recovery;
      await expect(alert).toHaveCount(0);
      await expect(page.locator('.executiveStoreCard').first()).toBeVisible({timeout:30000});
    }finally{await context.close();}
  });
}
