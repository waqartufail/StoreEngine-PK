import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile('public/password-reset.html','utf8'),browser=await chromium.launch();
let errors=0;
for(const [id,scenario] of [['A04','valid'],['A05','expired'],['A06','replay'],['A07','mismatch'],['X02','missing'],['X03','short'],['X03','minimum'],['X03','maximum'],['X04','double submit'],['X05','retry']]){
 const p=await browser.newPage();p.setDefaultTimeout(3500);
 try{
 let used=false,attempts=0,verified=0;
 await p.route('**/*',async r=>{
 const u=new URL(r.request().url());
 if(u.origin!=='https://example.test')return r.abort();
 if(u.pathname==='/password-reset.html')return r.fulfill({contentType:'text/html',body:html});
 if(u.pathname!=='/api/auth/password-reset-complete')return r.abort();
 const data=r.request().postDataJSON();
 if(data.action==='verify'){verified++;return r.fulfill({json:{valid:!used&&scenario!=='expired'}});}
 attempts++;await new Promise(resolve=>setTimeout(resolve,80));
 if(scenario==='retry'&&attempts===1)return r.fulfill({status:503,json:{message:'Unavailable'}});
 used=true;return r.fulfill({json:{complete:true}});
 });
 const url='https://example.test/password-reset.html?mode=resetPassword'+(scenario==='missing'?'':'&oobCode=fixture');
 await p.goto(url);
 const msg=x=>p.getByText(x).waitFor();
 if(['missing','expired'].includes(scenario)){
 await msg(/Invalid or expired/);assert.equal(verified,scenario==='missing'?0:1);assert.equal(attempts,0);assert.ok(await p.isHidden('#reset'));
 }else{
 await p.waitForSelector('#password');assert.ok(!p.url().includes('oobCode'));
 const password='Q9!'+'x'.repeat(({short:11,minimum:12,maximum:128}[scenario]||16)-3);
 await p.fill('#password',password);await p.fill('#confirmation',password+(scenario==='mismatch'?'b':''));
 await p.click('button');
 if(scenario==='mismatch'||scenario==='short'){
 if(scenario==='mismatch')await msg(/do not match/);else assert.equal(await p.locator('#password').evaluate(e=>e.validity.tooShort),true);
 assert.equal(attempts,0);
 }else{
 if(scenario==='double submit')await p.evaluate(()=>document.querySelector('form').requestSubmit());
 if(scenario==='retry'){await msg(/Unavailable/);assert.equal(attempts,1);await p.click('button');}
 await msg(/Password changed/);assert.equal(attempts,scenario==='retry'?2:1);assert.ok(await p.isHidden('#reset'));
 if(scenario==='replay'){await p.goto(url);await msg(/Invalid or expired/);assert.equal(attempts,1);}
 }}
 console.log('E2E-R003-'+id,scenario,'PASS');
 }catch(e){errors++;console.log('E2E-R003-'+id,scenario,'FAIL',e.message.slice(0,180));}finally{await p.close();}
}
await browser.close();process.exitCode=errors?1:0;