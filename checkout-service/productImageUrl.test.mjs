import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,store,route} from './engine.mjs';

function fixture(){
  const shop=store(1,'Fixture','Merchant','merchant@example.test','test','fixture');
  const state={...seed(),stores:[shop],nextProduct:1};
  const item={name:'Leaf',stock:4,price:100,sku:'LEAF',category:'Tea',weightKg:1,shippingCharge:0,promoKind:'None',promoValue:0};
  const save=(imageUrl,previous)=>route(state,['admin','products',String(previous?.id||0)],new URLSearchParams(),previous?'PUT':'POST',{...item,...previous,imageUrl},shop);
  return {shop,state,save};
}
test('Primary product image validation on create and update preserves inventory',()=>{
  const {shop,state,save}=fixture();
  for(const value of ['file:///invalid-image.png','http://example.test/a.png','//example.test/p.jpg','https://user@example.test/a',{},12]){
    assert.throws(()=>save(value),/secure product image/);
    assert.equal(state.nextProduct,1);
    assert.equal(shop.products.length,0);
  }
  save('https://example.test/leaf.png');
  const original=structuredClone(shop.products[0]);
  assert.throws(()=>save('file:///invalid-image.png',original),/secure product image/);
  assert.deepEqual(shop.products[0],original);
  for(const value of ['/api/media/example.png','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','']){
    save(value,shop.products[0]);
    assert.equal(shop.products[0].imageUrl,value);
    assert.equal(shop.products[0].stock,4);
  }
});
