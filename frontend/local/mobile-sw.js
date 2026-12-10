// Network-only application navigation. No CacheStorage, no API interception,
 // no personal-data persistence, no replay of payment or checkout mutations.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("fetch",event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=="GET"||r.mode!=="navigate"||u.origin!==self.location.origin||!["/","/index.html","/store.html","/admin.html","/admin"].includes(u.pathname))return;
 event.respondWith(fetch(r,{cache:"no-store"}).catch(()=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Buildzy offline</title><style>body{font:1rem system-ui;margin:12vh auto;padding:1.5rem;max-width:28rem;color:#172554;background:#fff}a{display:inline-block;padding:.8rem 1.1rem;background:#172554;color:white;border-radius:.5rem}</style><main><h1>You are offline</h1><p>Reconnect to view current data and complete orders or payments. This screen contains no saved account information.</p><a href="">Try again</a></main></html>',{status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Robots-Tag":"noindex","X-Content-Type-Options":"nosniff"}})));
});
