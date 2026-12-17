import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch();
for(const code of [0,409,429,503]){
const p=await browser.newPage();p.setDefaultTimeout(15000);
let down=true,calls=0,writes=0;
try {
await p.route('**/api/**',r=>{
if(r.request().method()==='POST'&&r.request().url().includes('register')){writes++;return r.abort()}
if(new URL(r.request().url()).pathname==='/api/registration-markets'&&++calls&&down)return code?r.fulfill({status:code,json:{}}):r.abort();
return r.continue();
});
await p.goto('https://storeengine-qa-web.pages.dev/admin.html');
await p.getByRole('button',{name:/New here/}).click();
const email=p.locator('input[name=email]');
await email.fill('buyer@example.com');
const retry=p.getByRole('button',{name:'Retry loading countries'});
await retry.waitFor();assert.ok(await p.locator('form button.cta').isDisabled());
down=false;await retry.press("Enter");
await p.locator('select[name=businessCountry]:enabled option[value=PK]').waitFor({state:'attached'});
assert.equal(await email.inputValue(),'buyer@example.com');assert.ok(await p.locator('form button.cta').isEnabled());assert.equal(writes,0);
console.log('PASS recovery',code||'offline',calls);
}catch(e){console.log('FAIL',code,calls,e.message.slice(0,350));process.exitCode=1}finally{await p.close()}
}
await browser.close()