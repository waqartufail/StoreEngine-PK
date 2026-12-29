const { test, expect } = require('@playwright/test');
const target = process.env.QA_TARGET || 'qa';
const url = `https://storeengine-${target}-web.pages.dev/executive.html`;
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(240000);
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
    const refresh=page.getByRole('button',{name:'Refresh',exact:true});
    const deadline=Date.now()+90000;
    while(await refresh.getAttribute('aria-busy')===null){
      if(Date.now()>=deadline)throw Error('DEPLOYMENT NOT READY: Refresh contract missing');
      await page.waitForTimeout(5000);
      await page.reload({waitUntil:'domcontentloaded'});
      await expect(refresh).toBeVisible({timeout:20000});
    }
    await search.fill('qa-auth');
    const saved=()=>page.evaluate(()=>sessionStorage.getItem('buildzy.executive.storeQuery'));
    await expect.poll(saved,{timeout:10000,message:'Search persisted before navigation'}).toBe('qa-auth');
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
    await expect.poll(saved,{timeout:10000,message:'Search persisted after reload'}).toBe('qa-auth');
    await page.getByText(/Back to stores/i).click();
    await expect(search).toHaveValue('qa-auth');
  } finally {await context.close();}
});
for (const fault of [503,429,409,'offline','timeout']) {
  test('X05 read-only request recovery '+fault,async ({browser})=>{
    const {context,page}=await session(browser);
    try {
      const refresh=page.getByRole('button',{name:'Refresh',exact:true});
      // Deployment can finish after the test runner starts. Reload the document,
      // not merely the locator, until the required application contract is live.
      const deadline=Date.now()+90000;
      while(await refresh.getAttribute('aria-busy')===null){
        if(Date.now()>=deadline)throw Error('DEPLOYMENT NOT READY: Executive Refresh busy-state contract missing');
        await page.waitForTimeout(5000);
        await page.reload({waitUntil:'domcontentloaded'});
        await expect(refresh).toBeVisible({timeout:20000});
      }
      const isRead=r=>r.method()==='GET' && /\/api\/owner\/stores\/?$/.test(new URL(r.url()).pathname);
      await expect(page.locator('.executiveStoreCard').first()).toBeVisible();
      const baseline=page.waitForResponse(r=>isRead(r.request())&&r.ok(),{timeout:25000});
      await refresh.click();
      await baseline;
      await expect(refresh).toBeEnabled({timeout:60000});
      await expect(refresh).toHaveAttribute('aria-busy','false',{timeout:60000});
      const observed=[];
      // Intercept the actual fetch boundary, independently of browser routing or proxy redirects.
      await page.evaluate(({fault})=>{
        const original=window.fetch;
        window.__x05={hits:0,original};
        window.fetch=async function(input,init){
          const u=new URL(input instanceof Request?input.url:String(input),location.href);
          const method=(init?.method||(input instanceof Request?input.method:'GET')).toUpperCase();
          if(method==='GET'&&/\/api\/owner\/stores\/?$/.test(u.pathname)){
            window.__x05.hits++;
            if(fault==='offline')throw new TypeError('Simulated network disconnect');
            if(fault==='timeout')throw new DOMException('Simulated timeout','TimeoutError');
            return new Response(JSON.stringify({message:'Simulated QA request failure'}),{status:fault,headers:{'Content-Type':'application/json'}});
          }
          return original.apply(this,arguments);
        };
      },{fault});
      page.on('request',r=>{if(isRead(r))observed.push(new URL(r.url()).pathname);});
      const alert=page.locator('.bzExecutiveStoreError[role=alert]');
      try {
        await expect(refresh).toBeEnabled();
        await refresh.click();
        await expect.poll(()=>page.evaluate(()=>window.__x05?.hits||0),{timeout:20000}).toBeGreaterThan(0);
        await expect(alert).toBeVisible({timeout:20000});
        await expect(alert).toContainText('Store data could not be refreshed.');
        await expect(alert).toContainText('Last confirmed data retained');
        await expect(page.locator('.executiveStoreCard').first()).toBeVisible();
      } catch(e) {
        console.log('X05 diagnostic',JSON.stringify({fault,hits:await page.evaluate(()=>window.__x05?.hits||0),observed,alerts:await page.getByRole('alert').count(),cards:await page.locator('.executiveStoreCard').count()}));
        throw e;
      } finally {
        await page.evaluate(()=>{if(window.__x05){window.fetch=window.__x05.original;delete window.__x05;}});
      }
      const retry=alert.getByRole('button',{name:'Retry stores',exact:true});
      await expect(retry).toBeEnabled();
      const recovery=page.waitForResponse(r=>isRead(r.request())&&r.ok(),{timeout:30000});
      await retry.click();
      await recovery;
      await expect(alert).toHaveCount(0);
      await expect(page.locator('.executiveStoreCard').first()).toBeVisible({timeout:30000});
    }finally{await context.close();}
  });
}
