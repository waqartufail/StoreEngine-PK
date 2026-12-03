import assert from "node:assert/strict";
import {pageUrl,seoHead,sitemapXml} from "./seoPublic.mjs";
const origin="https://example.com",slug="my-shop",brand={name:"A & B",seo:{}},product={id:1,name:"Test </script>",salePrice:100,stock:1};
assert.equal(pageUrl(origin,slug,1),"https://example.com/index.html?store=my-shop&product=1");
const head=seoHead({origin,slug,brand,product,productId:1});
assert.ok(head.includes("&lt;/script&gt;"));assert.ok(head.includes("InStock"));assert.ok(head.includes("PKR"));
assert.ok(seoHead({origin,slug,brand:{...brand,seo:{noindex:true}},product,productId:1}).includes("noindex,follow"));
assert.ok(sitemapXml([pageUrl(origin,slug,1)]).includes("&amp;product=1"));
