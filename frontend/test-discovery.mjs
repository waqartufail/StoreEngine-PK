import assert from "node:assert/strict";
import {discover,searchScore} from "./src/discovery.js";
const rows=[{id:1,name:"Wireless headphones",sku:"WH-001",category:"Audio",stock:3,salePrice:4000},{id:2,name:"Speaker",category:"Audio",stock:0,salePrice:2500,variants:[{sku:"SP-BLUE",label:"Blue"}]}];
assert.equal(discover(rows,"headphnes")[0].id,1);
assert.equal(discover(rows,"SP-BLUE")[0].id,2);
assert.equal(discover(rows,"audio",{inStock:true}).length,1);
assert.equal(discover(rows,"audio",{max:3000})[0].id,2);
assert.equal(searchScore(rows[0],"unrelated"),0);
console.log("Discovery tests passed");
