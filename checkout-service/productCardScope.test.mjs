import test from "node:test";
import assert from "node:assert/strict";
import {cleanCanvasCard,canvasCardForSlot,canvasCardForEditor,canvasRuleKey} from "./buildzyCanvas.mjs";

test("product card overrides follow an item across layouts and preserve inherited fields",()=>{
  const rules={odd:{action:"plus"},"row:1":{shape:"square"},"product:7":{shape:"circle",desktopColumns:6},"product:-1":{shape:"circle"}};
  const config=cleanCanvasCard({shape:"rounded",desktopColumns:3,rules});
  assert.equal(canvasRuleKey("product",7),"product:7");
  assert.equal(canvasCardForEditor(config,"product",7).shape,"circle");
  assert.equal(canvasCardForSlot(config,0,3,7).action,"plus");
  assert.equal(canvasCardForSlot(config,0,3,7).shape,"circle");
  assert.equal(canvasCardForSlot(config,6,2,7).shape,"circle");
  assert.equal(canvasCardForSlot(config,0,3,8).shape,"square");
  assert.equal(canvasCardForSlot(config,0,3).shape,"square");
  assert.equal(canvasCardForSlot(config,0,3,7).desktopColumns,3);
  assert.ok(!config.rules["product:-1"]);
});